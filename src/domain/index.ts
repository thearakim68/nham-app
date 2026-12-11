// NHAM domain logic (agent B). Pure functions, integer money math only, no currency conversion.
import type {
  Applicability,
  Basket,
  Currency,
  Deal,
  DealStatus,
  DealType,
  EffectiveStatus,
  Evaluation,
  Filters,
  Provider,
  UserContext,
} from './types';

export type {
  Applicability,
  Basket,
  Currency,
  Deal,
  DealStatus,
  DealType,
  EffectiveStatus,
  Evaluation,
  Filters,
  Provider,
  SourceEntry,
  UserContext,
} from './types';

export const STALE_AFTER_MS = 7 * 24 * 60 * 60 * 1000;

export const ALLOWED_HOSTS: readonly string[] = [
  'foodpanda.com.kh',
  'grab.com',
  'e-gets.com',
  'wownow.net',
  't.me',
  'ababank.com',
  'wingbank.com.kh',
  'ppcbank.com.kh',
  'acledabank.com.kh',
  'canadiabank.com.kh',
];

const DEAL_TYPES: readonly DealType[] = ['fixed', 'percent', 'bogo', 'free_delivery', 'membership', 'other'];
const CURRENCIES: readonly Currency[] = ['USD', 'KHR'];
const STATUSES: readonly DealStatus[] = ['verified', 'unverified', 'expired'];
const PROVIDERS: readonly Provider[] = ['foodpanda', 'grab', 'egets', 'wownow', 'other'];
const PERMISSIONS = ['public_summary', 'permission_requested', 'permission_granted'] as const;

// ---------- dates ----------

const ISO_FULL = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,3})?)?(Z|[+-]\d{2}:\d{2})$/;
const ISO_DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Parse a contract date to epoch ms, or NaN if invalid.
 * Full ISO strings must carry an explicit offset. A bare YYYY-MM-DD is read as an
 * Asia/Phnom_Penh (+07:00) calendar day: start of day, or the last ms of the day for 'end'
 * (inclusive end date).
 */
export function parseDealDate(value: unknown, bound: 'start' | 'end' = 'start'): number {
  if (typeof value !== 'string') return NaN;
  const s = value.trim();
  if (ISO_FULL.test(s)) return Date.parse(s);
  if (ISO_DATE_ONLY.test(s)) {
    return Date.parse(bound === 'end' ? `${s}T23:59:59.999+07:00` : `${s}T00:00:00.000+07:00`);
  }
  return NaN;
}

export function effectiveStatus(deal: Deal, now: Date): EffectiveStatus {
  if (deal.status === 'expired') return 'expired';
  const nowMs = now.getTime();
  const start = deal.startsAt === null ? null : parseDealDate(deal.startsAt, 'start');
  const end = deal.endsAt === null ? null : parseDealDate(deal.endsAt, 'end');
  const checked = parseDealDate(deal.checkedAt, 'start');
  // A valid end date in the past wins even if other dates are broken.
  if (end !== null && !Number.isNaN(end) && end < nowMs) return 'expired';
  if (
    Number.isNaN(nowMs) ||
    Number.isNaN(checked) ||
    (start !== null && Number.isNaN(start)) ||
    (end !== null && Number.isNaN(end))
  ) {
    return 'unverified';
  }
  if (deal.status !== 'verified') return 'unverified';
  if (start !== null && start > nowMs) return 'upcoming';
  if (nowMs - checked > STALE_AFTER_MS) return 'stale';
  return 'active';
}

// ---------- eligibility ----------

type Eligibility = 'eligible' | 'unknown' | 'not_eligible';

function norm(s: string): string {
  return s.normalize('NFC').trim().toLowerCase();
}

function restrictedMethods(deal: Deal): string[] {
  const methods = deal.paymentMethods.map(norm).filter((m) => m.length > 0);
  if (methods.length === 0 || methods.includes('any')) return [];
  return methods;
}

export function checkEligibility(deal: Deal, user: UserContext): Eligibility {
  let unknown = false;
  if (deal.newCustomerOnly === true) {
    if (user.isNewCustomer === false) return 'not_eligible';
    if (user.isNewCustomer === null) unknown = true;
  }
  if (deal.membershipRequired === true) {
    if (user.hasMembership === false) return 'not_eligible';
    if (user.hasMembership === null) unknown = true;
  }
  const methods = restrictedMethods(deal);
  if (methods.length > 0) {
    const mine = user.paymentMethods.map(norm).filter((m) => m.length > 0);
    if (mine.length === 0) unknown = true;
    else if (!mine.some((m) => methods.includes(m))) return 'not_eligible';
  }
  return unknown ? 'unknown' : 'eligible';
}

// ---------- evaluation ----------

function isNonNegInt(n: unknown): n is number {
  return typeof n === 'number' && Number.isSafeInteger(n) && n >= 0;
}

export function evaluateDeal(deal: Deal, basket: Basket, user: UserContext, now: Date): Evaluation {
  const assumptions: string[] = ['fees_unknown', 'no_stacking'];
  const add = (key: string) => {
    if (!assumptions.includes(key)) assumptions.push(key);
  };
  const result = (
    applicability: Applicability,
    savingMinor: number | null = null,
    maxSavingMinor: number | null = null,
    guaranteed = false,
  ): Evaluation => ({ dealId: deal.id, applicability, savingMinor, maxSavingMinor, guaranteed, assumptions });

  if (effectiveStatus(deal, now) !== 'active') return result('not_active');

  if (deal.type === 'membership' || deal.chanceBased) {
    add(deal.chanceBased ? 'chance_based' : 'membership_benefit');
    const max = deal.currency === basket.currency && isNonNegInt(deal.discountMinor) ? deal.discountMinor : null;
    return result('not_immediate', null, max);
  }

  if (deal.currency !== basket.currency) return result('currency_mismatch');

  const amount = isNonNegInt(basket.amountMinor) ? basket.amountMinor : null;
  if (amount === null) return result('applies'); // unusable basket: nothing can be computed

  if (deal.minimumSpendMinor !== null && amount < deal.minimumSpendMinor) return result('below_minimum');

  const eligibility = checkEligibility(deal, user);
  if (eligibility === 'not_eligible') return result('not_eligible');

  let saving: number | null = null;
  let maxSaving: number | null = null;

  if (deal.type === 'fixed') {
    if (isNonNegInt(deal.discountMinor)) {
      const value = Math.min(deal.discountMinor, amount);
      if (deal.upTo) {
        add('up_to');
        maxSaving = deal.discountMinor;
      } else {
        saving = value;
      }
    } else {
      add('value_unknown');
    }
  } else if (deal.type === 'percent') {
    const p = deal.percent;
    if (typeof p === 'number' && Number.isFinite(p) && p > 0 && p <= 100) {
      const computed = Math.min(amount, Math.floor((amount * p) / 100));
      if (deal.capMinor === null) {
        add('cap_unknown');
        if (deal.upTo) add('up_to');
        maxSaving = computed;
      } else if (isNonNegInt(deal.capMinor)) {
        const capped = Math.min(computed, deal.capMinor);
        if (deal.upTo) {
          add('up_to');
          maxSaving = capped;
        } else {
          saving = capped;
        }
      } else {
        add('cap_unknown');
      }
    } else {
      add('value_unknown');
    }
  } else if (deal.type === 'free_delivery') {
    add('fees_unknown');
  } else {
    add('value_unknown');
  }

  if (eligibility === 'unknown') {
    add('eligibility_unknown');
    return result('eligibility_unknown', saving, maxSaving, false);
  }
  return result('applies', saving, maxSaving, saving !== null);
}

// ---------- filter / search ----------

export function defaultFilters(): Filters {
  return {
    query: '',
    providers: [],
    cuisines: [],
    types: [],
    paymentMethods: [],
    maxMinimumSpendMinor: null,
    onlyEligible: false,
    includeUnverified: true,
  };
}

function matchesQuery(deal: Deal, query: string): boolean {
  const tokens = norm(query).split(/\s+/).filter((t) => t.length > 0);
  if (tokens.length === 0) return true;
  const haystack = norm(
    [deal.titleEn, deal.titleKh, deal.merchant, deal.provider, deal.code, deal.cuisine, deal.eligibilityNotes]
      .filter((v): v is string => typeof v === 'string')
      .join(' \n '),
  );
  return tokens.every((t) => haystack.includes(t));
}

export function filterDeals(deals: Deal[], filters: Filters, user: UserContext, now: Date): Deal[] {
  const cuisines = filters.cuisines.map(norm);
  const wantMethods = filters.paymentMethods.map(norm).filter((m) => m.length > 0);
  return deals.filter((deal) => {
    const status = effectiveStatus(deal, now);
    if (status === 'expired') return false;
    if (!filters.includeUnverified && status === 'unverified') return false;
    if (!matchesQuery(deal, filters.query)) return false;
    if (filters.providers.length > 0 && !filters.providers.includes(deal.provider)) return false;
    if (cuisines.length > 0 && (deal.cuisine === null || !cuisines.includes(norm(deal.cuisine)))) return false;
    if (filters.types.length > 0 && !filters.types.includes(deal.type)) return false;
    if (wantMethods.length > 0) {
      // Deals with no documented restriction (empty / 'any') are usable with any method.
      const restricted = restrictedMethods(deal);
      if (restricted.length > 0 && !restricted.some((m) => wantMethods.includes(m))) return false;
    }
    if (
      filters.maxMinimumSpendMinor !== null &&
      deal.minimumSpendMinor !== null &&
      deal.minimumSpendMinor > filters.maxMinimumSpendMinor
    ) {
      return false;
    }
    if (filters.onlyEligible && checkEligibility(deal, user) === 'not_eligible') return false;
    return true;
  });
}

// ---------- ranking ----------

function rankGroup(e: Evaluation): number {
  switch (e.applicability) {
    case 'applies':
      return e.guaranteed && e.savingMinor !== null ? 0 : 1;
    case 'eligibility_unknown':
      return 2;
    case 'below_minimum':
      return 3;
    case 'currency_mismatch':
      return 4;
    case 'not_immediate':
      return 5;
    case 'not_eligible':
      return 6;
    default:
      return 7;
  }
}

export function rankDeals(
  deals: Deal[],
  basket: Basket,
  user: UserContext,
  now: Date,
): { deal: Deal; evaluation: Evaluation }[] {
  const rows = deals.map((deal) => {
    const evaluation = evaluateDeal(deal, basket, user, now);
    const end = deal.endsAt === null ? NaN : parseDealDate(deal.endsAt, 'end');
    return { deal, evaluation, group: rankGroup(evaluation), end: Number.isNaN(end) ? Infinity : end };
  });
  rows.sort((a, b) => {
    if (a.group !== b.group) return a.group - b.group;
    if (a.group === 0) {
      const diff = (b.evaluation.savingMinor ?? 0) - (a.evaluation.savingMinor ?? 0);
      if (diff !== 0) return diff;
    }
    if (a.end !== b.end) return a.end < b.end ? -1 : 1;
    return a.deal.id < b.deal.id ? -1 : a.deal.id > b.deal.id ? 1 : 0;
  });
  return rows.map(({ deal, evaluation }) => ({ deal, evaluation }));
}

// ---------- links ----------

export function safeExternalUrl(url: string | null): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (trimmed === '' || /[\s\\\u0000-\u001f]/.test(trimmed)) return null;
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return null;
  }
  if (parsed.protocol !== 'https:') return null;
  if (parsed.username !== '' || parsed.password !== '') return null;
  if (parsed.port !== '') return null;
  const host = parsed.hostname.toLowerCase();
  const ok = ALLOWED_HOSTS.some((allowed) => host === allowed || host.endsWith(`.${allowed}`));
  return ok ? parsed.href : null;
}

// ---------- money ----------

function group3(digits: string): string {
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

export function formatMoney(minor: number, currency: Currency): string {
  if (typeof minor !== 'number' || !Number.isFinite(minor)) return '—';
  const whole = Math.round(minor);
  const sign = whole < 0 ? '-' : '';
  const abs = Math.abs(whole);
  if (currency === 'KHR') return `${sign}${group3(String(abs))}៛`;
  const dollars = Math.floor(abs / 100);
  const cents = abs % 100;
  return `${sign}$${group3(String(dollars))}.${String(cents).padStart(2, '0')}`;
}

// ---------- runtime validation ----------

function isStr(v: unknown): v is string {
  return typeof v === 'string';
}
function isNullOr<T>(v: unknown, check: (x: unknown) => x is T): v is T | null {
  return v === null || check(v);
}
function isBool(v: unknown): v is boolean {
  return typeof v === 'boolean';
}
function oneOf<T extends string>(v: unknown, allowed: readonly T[]): v is T {
  return typeof v === 'string' && (allowed as readonly string[]).includes(v);
}

function isDeal(r: unknown): r is Deal {
  if (typeof r !== 'object' || r === null || Array.isArray(r)) return false;
  const d = r as Record<string, unknown>;
  return (
    isStr(d.id) &&
    d.id.trim() !== '' &&
    oneOf(d.provider, PROVIDERS) &&
    isNullOr(d.merchant, isStr) &&
    isStr(d.titleKh) &&
    isStr(d.titleEn) &&
    oneOf(d.type, DEAL_TYPES) &&
    oneOf(d.currency, CURRENCIES) &&
    isNullOr(d.discountMinor, isNonNegInt) &&
    (d.percent === null || (typeof d.percent === 'number' && Number.isFinite(d.percent) && d.percent > 0 && d.percent <= 100)) &&
    isNullOr(d.capMinor, isNonNegInt) &&
    isNullOr(d.minimumSpendMinor, isNonNegInt) &&
    isNullOr(d.code, isStr) &&
    Array.isArray(d.paymentMethods) &&
    d.paymentMethods.every(isStr) &&
    isNullOr(d.newCustomerOnly, isBool) &&
    isNullOr(d.membershipRequired, isBool) &&
    isNullOr(d.startsAt, isStr) &&
    isNullOr(d.endsAt, isStr) &&
    isStr(d.checkedAt) &&
    isStr(d.sourceUrl) &&
    isNullOr(d.checkoutUrl, isStr) &&
    oneOf(d.status, STATUSES) &&
    isStr(d.eligibilityNotes) &&
    isStr(d.geography) &&
    oneOf(d.permissionStatus, PERMISSIONS) &&
    isBool(d.upTo) &&
    isBool(d.chanceBased) &&
    isNullOr(d.cuisine, isStr)
  );
}

/** Accepts an array of records (or `{ deals: [...] }`). Drops malformed and duplicate-id records; never throws. */
export function validateDeals(raw: unknown): Deal[] {
  try {
    let list: unknown = raw;
    if (!Array.isArray(list) && typeof list === 'object' && list !== null) {
      list = (list as Record<string, unknown>).deals;
    }
    if (!Array.isArray(list)) return [];
    const seen = new Set<string>();
    const out: Deal[] = [];
    for (const item of list) {
      try {
        if (isDeal(item) && !seen.has(item.id)) {
          seen.add(item.id);
          out.push(item);
        }
      } catch {
        // skip record
      }
    }
    return out;
  } catch {
    return [];
  }
}
