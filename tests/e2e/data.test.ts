// Release gate for the reviewed static data in data/deals.json and data/sources.json.
// Checks the frozen contract in src/domain/types.ts (`Deal`, `SourceEntry`).
import { describe, expect, it } from 'vitest';
// Loaded through Vite's import.meta.glob rather than node:fs on purpose: the project has no
// @types/node and tsconfig includes tests/, so node:fs imports would break `tsc --noEmit`
// (which is part of `npm run build`). A missing file yields an empty glob instead of a crash.
const files = import.meta.glob('../../data/*.json', { eager: true, import: 'default' }) as Record<string, unknown>;
const dealsPath = '../../data/deals.json';
const sourcesPath = '../../data/sources.json';
const hasDeals = dealsPath in files;
const hasSources = sourcesPath in files;
const DEAL_KEYS = [
  'id', 'provider', 'merchant', 'titleKh', 'titleEn', 'type', 'currency',
  'discountMinor', 'percent', 'capMinor', 'minimumSpendMinor', 'code',
  'paymentMethods', 'newCustomerOnly', 'membershipRequired', 'startsAt', 'endsAt',
  'checkedAt', 'sourceUrl', 'checkoutUrl', 'status', 'eligibilityNotes',
  'geography', 'permissionStatus', 'upTo', 'chanceBased', 'cuisine',
] as const;
const MONEY_KEYS = ['discountMinor', 'capMinor', 'minimumSpendMinor'] as const;
const TYPES = ['fixed', 'percent', 'bogo', 'free_delivery', 'membership', 'other'];
const CURRENCIES = ['USD', 'KHR'];
const STATUSES = ['verified', 'unverified', 'expired'];
const PROVIDERS = ['foodpanda', 'grab', 'egets', 'wownow', 'other'];
const PERMISSIONS = ['public_summary', 'permission_requested', 'permission_granted'];
const KHMER = /[ក-៿]/;
const STALE_MS = 7 * 24 * 60 * 60 * 1000;

type Rec = Record<string, unknown>;

function load(path: string): unknown {
  return files[path];
}

function isHttps(value: unknown): boolean {
  if (typeof value !== 'string') return false;
  try {
    return new URL(value).protocol === 'https:';
  } catch {
    return false;
  }
}

function label(d: Rec, i: number): string {
  return `deal[${i}] id=${String(d?.id)}`;
}

describe('release data files exist', () => {
  it('data/deals.json is present (required at release time)', () => {
    expect(hasDeals, `MISSING ${dealsPath} - agent C must deliver it (an empty array [] is valid) before release`).toBe(true);
  });
  it('data/sources.json is present (required at release time)', () => {
    expect(hasSources, `MISSING ${sourcesPath} - agent C must deliver the source directory before release`).toBe(true);
  });
});

describe('data/deals.json', () => {
  const deals = (hasDeals ? load(dealsPath) : []) as Rec[];
  const list = Array.isArray(deals) ? deals : [];
  const now = Date.now();

  it.skipIf(!hasDeals)('is an array of objects', () => {
    expect(Array.isArray(deals), 'deals.json must be a JSON array').toBe(true);
    list.forEach((d, i) => {
      expect(d !== null && typeof d === 'object' && !Array.isArray(d), `deal[${i}] must be an object`).toBe(true);
    });
  });

  it.skipIf(!hasDeals)('every deal has all contract keys', () => {
    list.forEach((d, i) => {
      const missing = DEAL_KEYS.filter((k) => !(k in d));
      expect(missing, `${label(d, i)} is missing keys`).toEqual([]);
    });
  });

  it.skipIf(!hasDeals)('ids are unique non-empty strings', () => {
    const ids = list.map((d) => d.id);
    ids.forEach((id, i) => expect(typeof id === 'string' && id.length > 0, `deal[${i}] id`).toBe(true));
    expect(new Set(ids).size, 'duplicate deal ids').toBe(ids.length);
  });

  it.skipIf(!hasDeals)('enums are valid', () => {
    list.forEach((d, i) => {
      const l = label(d, i);
      expect(STATUSES, `${l} status=${String(d.status)}`).toContain(d.status);
      expect(TYPES, `${l} type=${String(d.type)}`).toContain(d.type);
      expect(CURRENCIES, `${l} currency=${String(d.currency)}`).toContain(d.currency);
      expect(PROVIDERS, `${l} provider=${String(d.provider)}`).toContain(d.provider);
      expect(PERMISSIONS, `${l} permissionStatus=${String(d.permissionStatus)}`).toContain(d.permissionStatus);
    });
  });

  it.skipIf(!hasDeals)('sourceUrl and non-null checkoutUrl are https', () => {
    list.forEach((d, i) => {
      const l = label(d, i);
      expect(isHttps(d.sourceUrl), `${l} sourceUrl must be https: ${String(d.sourceUrl)}`).toBe(true);
      if (d.checkoutUrl !== null) {
        expect(isHttps(d.checkoutUrl), `${l} checkoutUrl must be https or null: ${String(d.checkoutUrl)}`).toBe(true);
      }
    });
  });

  it.skipIf(!hasDeals)('money fields are null or non-negative integers', () => {
    list.forEach((d, i) => {
      for (const k of MONEY_KEYS) {
        const v = d[k];
        const valid = v === null || (typeof v === 'number' && Number.isInteger(v) && v >= 0);
        expect(valid, `${label(d, i)} ${k}=${String(v)} must be null or a non-negative integer (minor units)`).toBe(true);
      }
      const p = d.percent;
      const pOk = p === null || (typeof p === 'number' && Number.isFinite(p) && p > 0 && p <= 100);
      expect(pOk, `${label(d, i)} percent=${String(p)} must be null or in (0, 100]`).toBe(true);
    });
  });

  it.skipIf(!hasDeals)('field types match the contract', () => {
    list.forEach((d, i) => {
      const l = label(d, i);
      expect(Array.isArray(d.paymentMethods) && (d.paymentMethods as unknown[]).every((m) => typeof m === 'string'), `${l} paymentMethods must be string[]`).toBe(true);
      for (const k of ['newCustomerOnly', 'membershipRequired'] as const) {
        expect(d[k] === null || typeof d[k] === 'boolean', `${l} ${k} must be boolean or null`).toBe(true);
      }
      for (const k of ['upTo', 'chanceBased'] as const) {
        expect(typeof d[k], `${l} ${k} must be boolean`).toBe('boolean');
      }
      for (const k of ['merchant', 'code', 'cuisine'] as const) {
        expect(d[k] === null || typeof d[k] === 'string', `${l} ${k} must be string or null`).toBe(true);
      }
      for (const k of ['titleEn', 'eligibilityNotes', 'geography'] as const) {
        expect(typeof d[k], `${l} ${k} must be a string`).toBe('string');
      }
      expect(String(d.titleEn).trim().length > 0, `${l} titleEn is empty`).toBe(true);
    });
  });

  it.skipIf(!hasDeals)('dates are ISO strings with an explicit offset', () => {
    const iso = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;
    list.forEach((d, i) => {
      const l = label(d, i);
      expect(typeof d.checkedAt === 'string' && iso.test(d.checkedAt), `${l} checkedAt=${String(d.checkedAt)}`).toBe(true);
      expect(Date.parse(String(d.checkedAt)) <= now + 60_000, `${l} checkedAt is in the future`).toBe(true);
      for (const k of ['startsAt', 'endsAt'] as const) {
        const v = d[k];
        expect(v === null || (typeof v === 'string' && iso.test(v)), `${l} ${k}=${String(v)} must be null or ISO with offset`).toBe(true);
      }
      if (typeof d.startsAt === 'string' && typeof d.endsAt === 'string') {
        expect(Date.parse(d.startsAt) <= Date.parse(d.endsAt), `${l} startsAt is after endsAt`).toBe(true);
      }
    });
  });

  it.skipIf(!hasDeals)('no verified deal is expired or stale (checkedAt older than 7 days)', () => {
    list
      .filter((d) => d.status === 'verified')
      .forEach((d, i) => {
        const l = label(d, i);
        if (d.endsAt !== null) {
          // endsAt is the INCLUSIVE end instant: expired only once now is strictly after it.
          expect(Date.parse(String(d.endsAt)) >= now, `${l} is 'verified' but endsAt ${String(d.endsAt)} is in the past - mark it expired`).toBe(true);
        }
        const age = now - Date.parse(String(d.checkedAt));
        expect(age <= STALE_MS, `${l} is 'verified' but checkedAt ${String(d.checkedAt)} is older than 7 days - re-check or mark unverified`).toBe(true);
      });
  });

  it.skipIf(!hasDeals)('titleKh contains Khmer characters', () => {
    list.forEach((d, i) => {
      expect(typeof d.titleKh === 'string' && KHMER.test(d.titleKh), `${label(d, i)} titleKh has no Khmer characters: ${String(d.titleKh)}`).toBe(true);
    });
  });
});

describe('data/sources.json', () => {
  const sources = (hasSources ? load(sourcesPath) : []) as Rec[];
  const list = Array.isArray(sources) ? sources : [];

  it.skipIf(!hasSources)('is a non-empty array', () => {
    expect(Array.isArray(sources), 'sources.json must be a JSON array').toBe(true);
    expect(list.length, 'the source directory must not be empty (it is the fallback when no verified deals exist)').toBeGreaterThan(0);
  });

  it.skipIf(!hasSources)('every source has contract keys and an https url', () => {
    const keys = ['id', 'provider', 'nameEn', 'nameKh', 'url', 'noteEn', 'noteKh', 'checkedAt'];
    list.forEach((s, i) => {
      const l = `source[${i}] id=${String(s?.id)}`;
      const missing = keys.filter((k) => !(k in s));
      expect(missing, `${l} is missing keys`).toEqual([]);
      expect(isHttps(s.url), `${l} url must be https: ${String(s.url)}`).toBe(true);
      expect(typeof s.nameKh === 'string' && KHMER.test(s.nameKh), `${l} nameKh has no Khmer characters`).toBe(true);
    });
    const ids = list.map((s) => s.id);
    expect(new Set(ids).size, 'duplicate source ids').toBe(ids.length);
  });
});
