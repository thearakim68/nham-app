import { describe, expect, it } from 'vitest';
import {
  defaultFilters,
  effectiveStatus,
  evaluateDeal,
  filterDeals,
  formatMoney,
  rankDeals,
  safeExternalUrl,
  validateDeals,
} from './index';
import type { Basket, Deal, UserContext } from './index';

// All deals below are SYNTHETIC TEST FIXTURES. They are not real offers.
const NOW = new Date('2026-12-11T12:00:00+07:00');

function fixture(over: Partial<Deal> = {}): Deal {
  return {
    id: 'FIXTURE-base',
    provider: 'foodpanda',
    merchant: 'FIXTURE Test Kitchen',
    titleKh: 'បញ្ចុះតម្លៃសាកល្បង',
    titleEn: 'FIXTURE test discount',
    type: 'fixed',
    currency: 'USD',
    discountMinor: 200,
    percent: null,
    capMinor: null,
    minimumSpendMinor: null,
    code: 'FIXTURECODE',
    paymentMethods: [],
    newCustomerOnly: null,
    membershipRequired: null,
    startsAt: '2026-12-01T00:00:00+07:00',
    endsAt: '2026-12-31T23:59:59+07:00',
    checkedAt: '2026-12-10T09:00:00+07:00',
    sourceUrl: 'https://www.foodpanda.com.kh/fixture',
    checkoutUrl: null,
    status: 'verified',
    eligibilityNotes: 'FIXTURE notes',
    geography: 'Phnom Penh',
    permissionStatus: 'public_summary',
    upTo: false,
    chanceBased: false,
    cuisine: 'khmer',
    ...over,
  };
}

const ANY_USER: UserContext = { paymentMethods: [], isNewCustomer: null, hasMembership: null };
const usd = (amountMinor: number): Basket => ({ amountMinor, currency: 'USD' });
const khr = (amountMinor: number): Basket => ({ amountMinor, currency: 'KHR' });

describe('effectiveStatus: expiry boundaries', () => {
  const end = '2026-12-11T23:59:59+07:00';
  it('is active exactly at the inclusive end instant', () => {
    expect(effectiveStatus(fixture({ endsAt: end }), new Date(end))).toBe('active');
  });
  it('is expired one millisecond after the end instant', () => {
    const after = new Date(new Date(end).getTime() + 1);
    expect(effectiveStatus(fixture({ endsAt: end }), after)).toBe('expired');
  });
  it('is active one millisecond before the end instant', () => {
    const before = new Date(new Date(end).getTime() - 1);
    expect(effectiveStatus(fixture({ endsAt: end }), before)).toBe('active');
  });
  it('uses the +07:00 offset, not the UTC calendar day', () => {
    // 2026-12-11T23:59:59+07:00 === 2026-12-11T16:59:59Z
    expect(effectiveStatus(fixture({ endsAt: end }), new Date('2026-12-11T16:59:59Z'))).toBe('active');
    expect(effectiveStatus(fixture({ endsAt: end }), new Date('2026-12-11T17:00:00Z'))).toBe('expired');
  });
  it('treats a bare end date as inclusive through the end of that Phnom Penh day', () => {
    const d = fixture({ endsAt: '2026-12-11' });
    expect(effectiveStatus(d, new Date('2026-12-11T23:59:59.999+07:00'))).toBe('active');
    expect(effectiveStatus(d, new Date('2026-12-12T00:00:00+07:00'))).toBe('expired');
  });
  it('status expired always wins', () => {
    expect(effectiveStatus(fixture({ status: 'expired', endsAt: null }), NOW)).toBe('expired');
  });
  it('is upcoming before startsAt and active at startsAt', () => {
    const d = fixture({ startsAt: '2026-12-12T00:00:00+07:00' });
    expect(effectiveStatus(d, NOW)).toBe('upcoming');
    expect(effectiveStatus(d, new Date('2026-12-12T00:00:00+07:00'))).toBe('active');
  });
  it('null start and end dates are allowed', () => {
    expect(effectiveStatus(fixture({ startsAt: null, endsAt: null }), NOW)).toBe('active');
  });
  it('unverified status stays unverified', () => {
    expect(effectiveStatus(fixture({ status: 'unverified' }), NOW)).toBe('unverified');
  });
  it('invalid date strings are never presented as live', () => {
    expect(effectiveStatus(fixture({ endsAt: 'next friday' }), NOW)).toBe('unverified');
    expect(effectiveStatus(fixture({ startsAt: '31/12/2026' }), NOW)).toBe('unverified');
    expect(effectiveStatus(fixture({ checkedAt: '' }), NOW)).toBe('unverified');
    expect(effectiveStatus(fixture({ endsAt: '2026-12-31T23:59:59' }), NOW)).toBe('unverified'); // no offset
    expect(effectiveStatus(fixture(), new Date(NaN))).toBe('unverified');
  });
});

describe('effectiveStatus: stale data', () => {
  it('is active when checked exactly 7 days ago', () => {
    expect(effectiveStatus(fixture({ checkedAt: '2026-12-04T12:00:00+07:00' }), NOW)).toBe('active');
  });
  it('is stale when checked more than 7 days ago', () => {
    expect(effectiveStatus(fixture({ checkedAt: '2026-12-04T11:59:59+07:00' }), NOW)).toBe('stale');
  });
  it('stale deals are not evaluated as live savings', () => {
    const e = evaluateDeal(fixture({ checkedAt: '2026-11-01T09:00:00+07:00' }), usd(1000), ANY_USER, NOW);
    expect(e.applicability).toBe('not_active');
    expect(e.savingMinor).toBeNull();
    expect(e.guaranteed).toBe(false);
  });
});

describe('evaluateDeal: activity and separation', () => {
  it.each([
    ['expired', fixture({ endsAt: '2026-12-10T23:59:59+07:00' })],
    ['upcoming', fixture({ startsAt: '2026-12-20T00:00:00+07:00' })],
    ['unverified', fixture({ status: 'unverified' })],
  ])('%s deal => not_active with null saving', (_name, deal) => {
    const e = evaluateDeal(deal, usd(1000), ANY_USER, NOW);
    expect(e.applicability).toBe('not_active');
    expect(e.savingMinor).toBeNull();
  });
  it('membership deals are not immediate food savings', () => {
    const e = evaluateDeal(fixture({ type: 'membership', discountMinor: 500 }), usd(1000), ANY_USER, NOW);
    expect(e.applicability).toBe('not_immediate');
    expect(e.savingMinor).toBeNull();
    expect(e.maxSavingMinor).toBe(500);
    expect(e.guaranteed).toBe(false);
  });
  it('chance-based rewards are not immediate food savings', () => {
    const e = evaluateDeal(fixture({ chanceBased: true }), usd(1000), ANY_USER, NOW);
    expect(e.applicability).toBe('not_immediate');
    expect(e.savingMinor).toBeNull();
  });
});

describe('evaluateDeal: savings, caps and fees', () => {
  it('fixed discount is guaranteed and capped at the basket', () => {
    const e = evaluateDeal(fixture({ discountMinor: 200 }), usd(1000), ANY_USER, NOW);
    expect(e).toMatchObject({ applicability: 'applies', savingMinor: 200, maxSavingMinor: null, guaranteed: true });
    expect(evaluateDeal(fixture({ discountMinor: 500 }), usd(300), ANY_USER, NOW).savingMinor).toBe(300);
  });
  it('always states fees unknown and no stacking', () => {
    const e = evaluateDeal(fixture(), usd(1000), ANY_USER, NOW);
    expect(e.assumptions).toContain('fees_unknown');
    expect(e.assumptions).toContain('no_stacking');
  });
  it('"up to" fixed discount is not guaranteed', () => {
    const e = evaluateDeal(fixture({ discountMinor: 500, upTo: true }), usd(1000), ANY_USER, NOW);
    expect(e).toMatchObject({ applicability: 'applies', savingMinor: null, maxSavingMinor: 500, guaranteed: false });
    expect(e.assumptions).toContain('up_to');
  });
  it('null discount is unknown, never zero-as-fact', () => {
    const e = evaluateDeal(fixture({ discountMinor: null }), usd(1000), ANY_USER, NOW);
    expect(e.savingMinor).toBeNull();
    expect(e.guaranteed).toBe(false);
  });
  it('percent with known cap is capped', () => {
    const d = fixture({ type: 'percent', discountMinor: null, percent: 50, capMinor: 300 });
    expect(evaluateDeal(d, usd(1000), ANY_USER, NOW)).toMatchObject({ savingMinor: 300, guaranteed: true });
    expect(evaluateDeal(d, usd(400), ANY_USER, NOW)).toMatchObject({ savingMinor: 200, guaranteed: true });
  });
  it('percent with unknown cap is an upper bound only', () => {
    const d = fixture({ type: 'percent', discountMinor: null, percent: 20, capMinor: null });
    const e = evaluateDeal(d, usd(1000), ANY_USER, NOW);
    expect(e).toMatchObject({ applicability: 'applies', savingMinor: null, maxSavingMinor: 200, guaranteed: false });
    expect(e.assumptions).toContain('cap_unknown');
  });
  it('percent with null percent is unknown', () => {
    const d = fixture({ type: 'percent', discountMinor: null, percent: null, capMinor: 300 });
    expect(evaluateDeal(d, usd(1000), ANY_USER, NOW).savingMinor).toBeNull();
  });
  it('free delivery / bogo / other never invent a value', () => {
    for (const type of ['free_delivery', 'bogo', 'other'] as const) {
      const e = evaluateDeal(fixture({ type, discountMinor: null }), usd(1000), ANY_USER, NOW);
      expect(e.applicability).toBe('applies');
      expect(e.savingMinor).toBeNull();
      expect(e.guaranteed).toBe(false);
      expect(e.assumptions).toContain('fees_unknown');
    }
  });
});

describe('evaluateDeal: minimum spend', () => {
  const d = fixture({ minimumSpendMinor: 1000 });
  it('below minimum does not apply', () => {
    const e = evaluateDeal(d, usd(999), ANY_USER, NOW);
    expect(e.applicability).toBe('below_minimum');
    expect(e.savingMinor).toBeNull();
  });
  it('exactly at minimum applies', () => {
    expect(evaluateDeal(d, usd(1000), ANY_USER, NOW).applicability).toBe('applies');
  });
});

describe('evaluateDeal: eligibility', () => {
  it('new-customer-only', () => {
    const d = fixture({ newCustomerOnly: true });
    expect(evaluateDeal(d, usd(1000), { ...ANY_USER, isNewCustomer: false }, NOW).applicability).toBe('not_eligible');
    const unknown = evaluateDeal(d, usd(1000), ANY_USER, NOW);
    expect(unknown).toMatchObject({ applicability: 'eligibility_unknown', savingMinor: 200, guaranteed: false });
    const yes = evaluateDeal(d, usd(1000), { ...ANY_USER, isNewCustomer: true }, NOW);
    expect(yes).toMatchObject({ applicability: 'applies', savingMinor: 200, guaranteed: true });
  });
  it('membership required', () => {
    const d = fixture({ membershipRequired: true });
    expect(evaluateDeal(d, usd(1000), { ...ANY_USER, hasMembership: false }, NOW).applicability).toBe('not_eligible');
    expect(evaluateDeal(d, usd(1000), ANY_USER, NOW).applicability).toBe('eligibility_unknown');
    expect(evaluateDeal(d, usd(1000), { ...ANY_USER, hasMembership: true }, NOW).applicability).toBe('applies');
  });
  it('eligible cards / payment methods', () => {
    const d = fixture({ paymentMethods: ['aba', 'ppcbank_visa'] });
    expect(evaluateDeal(d, usd(1000), { ...ANY_USER, paymentMethods: ['wing'] }, NOW).applicability).toBe('not_eligible');
    expect(evaluateDeal(d, usd(1000), { ...ANY_USER, paymentMethods: ['wing', 'ABA'] }, NOW).applicability).toBe('applies');
    const unknown = evaluateDeal(d, usd(1000), ANY_USER, NOW);
    expect(unknown).toMatchObject({ applicability: 'eligibility_unknown', guaranteed: false });
  });
  it('"any" or empty payment methods do not restrict', () => {
    const user = { ...ANY_USER, paymentMethods: ['wing'] };
    expect(evaluateDeal(fixture({ paymentMethods: ['any'] }), usd(1000), user, NOW).applicability).toBe('applies');
    expect(evaluateDeal(fixture({ paymentMethods: [] }), usd(1000), ANY_USER, NOW).applicability).toBe('applies');
  });
  it('false / null flags do not restrict', () => {
    const d = fixture({ newCustomerOnly: false, membershipRequired: null });
    expect(evaluateDeal(d, usd(1000), { ...ANY_USER, isNewCustomer: false }, NOW).applicability).toBe('applies');
  });
});

describe('integer precision and currency', () => {
  it('15% of 1999 cents floors to 299 cents', () => {
    const d = fixture({ type: 'percent', discountMinor: null, percent: 15, capMinor: 10000 });
    const e = evaluateDeal(d, usd(1999), ANY_USER, NOW);
    expect(e.savingMinor).toBe(299);
    expect(Number.isInteger(e.savingMinor)).toBe(true);
  });
  it('percent results are always integers', () => {
    const d = fixture({ type: 'percent', discountMinor: null, percent: 7, capMinor: 1_000_000 });
    for (const amount of [1, 3, 33, 101, 999, 1001, 12345]) {
      const s = evaluateDeal(d, usd(amount), ANY_USER, NOW).savingMinor;
      expect(Number.isInteger(s)).toBe(true);
      expect(s).toBe(Math.floor((amount * 7) / 100));
    }
  });
  it('large KHR basket stays exact', () => {
    const d = fixture({ type: 'percent', currency: 'KHR', discountMinor: null, percent: 15, capMinor: 500_000_000 });
    expect(evaluateDeal(d, khr(1_234_567_800), ANY_USER, NOW).savingMinor).toBe(185_185_170);
    const fixed = fixture({ currency: 'KHR', discountMinor: 8000 });
    expect(evaluateDeal(fixed, khr(45_000), ANY_USER, NOW).savingMinor).toBe(8000);
  });
  it('never converts between currencies', () => {
    const e = evaluateDeal(fixture({ currency: 'USD', discountMinor: 200 }), khr(40_000), ANY_USER, NOW);
    expect(e).toMatchObject({ applicability: 'currency_mismatch', savingMinor: null, maxSavingMinor: null, guaranteed: false });
    const e2 = evaluateDeal(fixture({ currency: 'KHR', discountMinor: 8000 }), usd(1000), ANY_USER, NOW);
    expect(e2.applicability).toBe('currency_mismatch');
    expect(e2.savingMinor).toBeNull();
  });
  it('formatMoney', () => {
    expect(formatMoney(1250, 'USD')).toBe('$12.50');
    expect(formatMoney(5, 'USD')).toBe('$0.05');
    expect(formatMoney(0, 'USD')).toBe('$0.00');
    expect(formatMoney(123456789, 'USD')).toBe('$1,234,567.89');
    expect(formatMoney(12000, 'KHR')).toBe('12,000៛');
    expect(formatMoney(500, 'KHR')).toBe('500៛');
    expect(formatMoney(1_234_567_800, 'KHR')).toBe('1,234,567,800៛');
    expect(formatMoney(NaN, 'USD')).toBe('—');
  });
});

describe('filterDeals and search', () => {
  const deals: Deal[] = [
    fixture({ id: 'FIXTURE-a', provider: 'foodpanda', cuisine: 'khmer', titleEn: 'FIXTURE noodle deal', titleKh: 'គុយទាវបញ្ចុះតម្លៃ', minimumSpendMinor: 500, paymentMethods: ['aba'] }),
    fixture({ id: 'FIXTURE-b', provider: 'grab', cuisine: 'pizza', type: 'percent', discountMinor: null, percent: 20, merchant: 'FIXTURE Pizza Lab', code: 'SLICE20', minimumSpendMinor: 2000 }),
    fixture({ id: 'FIXTURE-c', provider: 'egets', cuisine: null, type: 'free_delivery', discountMinor: null, status: 'unverified', eligibilityNotes: 'FIXTURE weekend only' }),
    fixture({ id: 'FIXTURE-d', provider: 'wownow', status: 'expired' }),
    fixture({ id: 'FIXTURE-e', provider: 'wownow', endsAt: '2026-12-01T00:00:00+07:00' }),
    fixture({ id: 'FIXTURE-f', provider: 'other', newCustomerOnly: true, minimumSpendMinor: 999_999 }),
  ];
  const ids = (over: Partial<ReturnType<typeof defaultFilters>>, user = ANY_USER) =>
    filterDeals(deals, { ...defaultFilters(), ...over }, user, NOW).map((d) => d.id);

  it('default filters hide only expired deals', () => {
    expect(ids({})).toEqual(['FIXTURE-a', 'FIXTURE-b', 'FIXTURE-c', 'FIXTURE-f']);
  });
  it('includeUnverified=false hides unverified', () => {
    expect(ids({ includeUnverified: false })).toEqual(['FIXTURE-a', 'FIXTURE-b', 'FIXTURE-f']);
  });
  it('query is case-insensitive across fields', () => {
    expect(ids({ query: 'NOODLE' })).toEqual(['FIXTURE-a']);
    expect(ids({ query: 'pizza lab' })).toEqual(['FIXTURE-b']);
    expect(ids({ query: 'slice20' })).toEqual(['FIXTURE-b']);
    expect(ids({ query: 'egets' })).toEqual(['FIXTURE-c']);
    expect(ids({ query: 'weekend' })).toEqual(['FIXTURE-c']);
    expect(ids({ query: '  ' })).toHaveLength(4);
    expect(ids({ query: 'zzz-no-match' })).toEqual([]);
  });
  it('Khmer substring query works', () => {
    expect(ids({ query: 'គុយទាវ' })).toEqual(['FIXTURE-a']);
    expect(ids({ query: 'បញ្ចុះតម្លៃ' })).toHaveLength(4);
  });
  it('OR within a facet, AND across facets', () => {
    expect(ids({ providers: ['foodpanda', 'grab'] })).toEqual(['FIXTURE-a', 'FIXTURE-b']);
    expect(ids({ providers: ['foodpanda', 'grab'], types: ['percent'] })).toEqual(['FIXTURE-b']);
    expect(ids({ cuisines: ['Pizza', 'khmer'], providers: ['grab'] })).toEqual(['FIXTURE-b']);
    expect(ids({ types: ['free_delivery'], providers: ['grab'] })).toEqual([]);
  });
  it('budget keeps null or affordable minimum spend', () => {
    expect(ids({ maxMinimumSpendMinor: 1000 })).toEqual(['FIXTURE-a', 'FIXTURE-c']);
    expect(ids({ maxMinimumSpendMinor: 500 })).toEqual(['FIXTURE-a', 'FIXTURE-c']);
    expect(ids({ maxMinimumSpendMinor: 499 })).toEqual(['FIXTURE-c']);
  });
  it('payment method filter keeps matching and unrestricted deals', () => {
    expect(ids({ paymentMethods: ['wing'] })).toEqual(['FIXTURE-b', 'FIXTURE-c', 'FIXTURE-f']);
    expect(ids({ paymentMethods: ['wing', 'aba'] })).toHaveLength(4);
  });
  it('onlyEligible drops known-ineligible deals and ignores minimum spend', () => {
    expect(ids({ onlyEligible: true })).toEqual(['FIXTURE-a', 'FIXTURE-b', 'FIXTURE-c', 'FIXTURE-f']);
    expect(ids({ onlyEligible: true }, { paymentMethods: ['wing'], isNewCustomer: false, hasMembership: null })).toEqual([
      'FIXTURE-b',
      'FIXTURE-c',
    ]);
  });
  it('empty deal list', () => {
    expect(filterDeals([], defaultFilters(), ANY_USER, NOW)).toEqual([]);
    expect(rankDeals([], usd(1000), ANY_USER, NOW)).toEqual([]);
  });
  it('defaultFilters returns a fresh neutral object', () => {
    const a = defaultFilters();
    a.providers.push('grab');
    expect(defaultFilters().providers).toEqual([]);
    expect(defaultFilters()).toMatchObject({ query: '', onlyEligible: false, maxMinimumSpendMinor: null });
  });
});

describe('rankDeals', () => {
  const deals: Deal[] = [
    fixture({ id: 'FIXTURE-upto', discountMinor: 9900, upTo: true }),
    fixture({ id: 'FIXTURE-nocap', type: 'percent', discountMinor: null, percent: 90, capMinor: null }),
    fixture({ id: 'FIXTURE-small', discountMinor: 100 }),
    fixture({ id: 'FIXTURE-big', discountMinor: 300 }),
    fixture({ id: 'FIXTURE-member', type: 'membership', discountMinor: 5000 }),
    fixture({ id: 'FIXTURE-lucky', chanceBased: true, discountMinor: 5000 }),
    fixture({ id: 'FIXTURE-khr', currency: 'KHR', discountMinor: 900_000 }),
    fixture({ id: 'FIXTURE-min', discountMinor: 800, minimumSpendMinor: 5000 }),
    fixture({ id: 'FIXTURE-newonly', discountMinor: 700, newCustomerOnly: true }),
    fixture({ id: 'FIXTURE-card', discountMinor: 600, paymentMethods: ['aba'] }),
    fixture({ id: 'FIXTURE-expired', discountMinor: 9000, status: 'expired' }),
    fixture({ id: 'FIXTURE-delivery', type: 'free_delivery', discountMinor: null }),
  ];
  const user: UserContext = { paymentMethods: ['wing'], isNewCustomer: null, hasMembership: null };
  const ranked = rankDeals(deals, usd(1000), user, NOW);
  const order = ranked.map((r) => r.deal.id);

  it('orders guaranteed savings first, largest first', () => {
    expect(order.slice(0, 2)).toEqual(['FIXTURE-big', 'FIXTURE-small']);
  });
  it('never ranks an incomplete total above a known guaranteed saving', () => {
    const lastGuaranteed = Math.max(
      ...ranked.map((r, i) => (r.evaluation.guaranteed && r.evaluation.savingMinor !== null ? i : -1)),
    );
    const firstIncomplete = ranked.findIndex((r) => !r.evaluation.guaranteed || r.evaluation.savingMinor === null);
    expect(lastGuaranteed).toBeLessThan(firstIncomplete);
    expect(order.indexOf('FIXTURE-upto')).toBeGreaterThan(order.indexOf('FIXTURE-small'));
    expect(order.indexOf('FIXTURE-nocap')).toBeGreaterThan(order.indexOf('FIXTURE-small'));
  });
  it('follows the full applicability order', () => {
    expect(ranked.map((r) => r.evaluation.applicability)).toEqual([
      'applies',
      'applies',
      'applies',
      'applies',
      'applies',
      'eligibility_unknown',
      'below_minimum',
      'currency_mismatch',
      'not_immediate',
      'not_immediate',
      'not_eligible',
      'not_active',
    ]);
  });
  it('membership and chance-based sit below every applicable deal', () => {
    const lastApplies = order.indexOf('FIXTURE-delivery');
    expect(order.indexOf('FIXTURE-member')).toBeGreaterThan(lastApplies);
    expect(order.indexOf('FIXTURE-lucky')).toBeGreaterThan(lastApplies);
  });
  it('tie-breaks by soonest end date, then id', () => {
    const tie = rankDeals(
      [
        fixture({ id: 'FIXTURE-z', endsAt: '2026-12-31T23:59:59+07:00' }),
        fixture({ id: 'FIXTURE-y', endsAt: null }),
        fixture({ id: 'FIXTURE-x', endsAt: '2026-12-15T23:59:59+07:00' }),
        fixture({ id: 'FIXTURE-w', endsAt: '2026-12-31T23:59:59+07:00' }),
      ],
      usd(1000),
      ANY_USER,
      NOW,
    ).map((r) => r.deal.id);
    expect(tie).toEqual(['FIXTURE-x', 'FIXTURE-w', 'FIXTURE-z', 'FIXTURE-y']);
  });
  it('does not mutate the input', () => {
    const before = deals.map((d) => d.id);
    rankDeals(deals, usd(1000), user, NOW);
    expect(deals.map((d) => d.id)).toEqual(before);
  });
});

describe('safeExternalUrl', () => {
  it('accepts https allowlisted hosts and subdomains', () => {
    expect(safeExternalUrl('https://www.foodpanda.com.kh/deals?x=1')).toBe('https://www.foodpanda.com.kh/deals?x=1');
    expect(safeExternalUrl('https://foodpanda.com.kh')).toBe('https://foodpanda.com.kh/');
    expect(safeExternalUrl('https://food.grab.com/kh/en/')).toBe('https://food.grab.com/kh/en/');
    expect(safeExternalUrl('https://t.me/fixturechannel')).toBe('https://t.me/fixturechannel');
    expect(safeExternalUrl('HTTPS://WWW.ABABANK.COM/promo')).toBe('https://www.ababank.com/promo');
  });
  it.each([
    null,
    '',
    'not a url',
    'javascript:alert(1)',
    'data:text/html,<script>alert(1)</script>',
    'http://www.foodpanda.com.kh/',
    'ftp://grab.com/',
    '//grab.com/path',
    'https://foodpanda.com.kh.evil.com/',
    'https://evilfoodpanda.com.kh/',
    'https://evil.com/?next=https://grab.com',
    'https://grab.com@evil.com/',
    'https://user:pass@grab.com/',
    'https://example.com/',
    'https://grab.com:8443/',
    'https://grab.com\\@evil.com/',
  ])('rejects %s', (url) => {
    expect(safeExternalUrl(url)).toBeNull();
  });
});

describe('validateDeals', () => {
  it('returns [] for empty or garbage input without throwing', () => {
    for (const raw of [undefined, null, 0, 'deals', true, {}, [], { deals: 'nope' }, [null, 1, 'x', [], {}]]) {
      expect(validateDeals(raw)).toEqual([]);
    }
  });
  it('keeps valid records and drops malformed ones', () => {
    const good = fixture({ id: 'FIXTURE-good' });
    const raw: unknown[] = [
      good,
      { ...fixture({ id: 'FIXTURE-bad-type' }), type: 'cashback' },
      { ...fixture({ id: 'FIXTURE-bad-float' }), discountMinor: 1.5 },
      { ...fixture({ id: 'FIXTURE-bad-negative' }), minimumSpendMinor: -1 },
      { ...fixture({ id: 'FIXTURE-bad-currency' }), currency: 'THB' },
      { ...fixture({ id: 'FIXTURE-bad-status' }), status: 'live' },
      { ...fixture({ id: 'FIXTURE-bad-methods' }), paymentMethods: 'aba' },
      { ...fixture({ id: 'FIXTURE-bad-undefined' }), merchant: undefined },
      { ...fixture({ id: 'FIXTURE-bad-string-number' }), discountMinor: '200' },
      { ...fixture({ id: 'FIXTURE-bad-upto' }), upTo: 'yes' },
      { id: 'FIXTURE-partial' },
      good, // duplicate id
    ];
    expect(validateDeals(raw)).toEqual([good]);
    expect(validateDeals({ deals: raw })).toEqual([good]);
  });
  it('accepts null for every nullable field', () => {
    const d = fixture({
      merchant: null,
      discountMinor: null,
      percent: null,
      capMinor: null,
      minimumSpendMinor: null,
      code: null,
      newCustomerOnly: null,
      membershipRequired: null,
      startsAt: null,
      endsAt: null,
      checkoutUrl: null,
      cuisine: null,
    });
    expect(validateDeals([d])).toEqual([d]);
  });
});
