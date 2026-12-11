// FROZEN CONTRACT (lead-owned). Do not change without the lead.
// Unknown values stay null. Money is integer minor units (USD cents, KHR riel x1 — KHR minor = riel).
// Dates are ISO strings with explicit +07:00 offset (Asia/Phnom_Penh); endsAt is INCLUSIVE end instant.

export type DealType = 'fixed' | 'percent' | 'bogo' | 'free_delivery' | 'membership' | 'other';
export type Currency = 'USD' | 'KHR';
export type DealStatus = 'verified' | 'unverified' | 'expired';
export type Provider = 'foodpanda' | 'grab' | 'egets' | 'wownow' | 'other';

export interface Deal {
  id: string;
  provider: Provider;
  merchant: string | null;
  titleKh: string;
  titleEn: string;
  type: DealType;
  currency: Currency;
  /** Fixed discount amount, minor units. For "up to" offers set upTo=true. */
  discountMinor: number | null;
  percent: number | null;
  capMinor: number | null;
  minimumSpendMinor: number | null;
  code: string | null;
  /** e.g. 'aba', 'wing', 'ppcbank_visa', 'any'. Empty = unknown / not restricted per source. */
  paymentMethods: string[];
  newCustomerOnly: boolean | null;
  membershipRequired: boolean | null;
  startsAt: string | null;
  endsAt: string | null;
  checkedAt: string;
  sourceUrl: string;
  checkoutUrl: string | null;
  status: DealStatus;
  eligibilityNotes: string;
  geography: string;
  permissionStatus: 'public_summary' | 'permission_requested' | 'permission_granted';
  /** true when the source says "up to" (not guaranteed). */
  upTo: boolean;
  /** true for lucky-draw / surprise-box style rewards. */
  chanceBased: boolean;
  cuisine: string | null;
}

/** A source-directory entry: a place users can check for offers themselves. */
export interface SourceEntry {
  id: string;
  provider: Provider | 'bank' | 'directory';
  nameEn: string;
  nameKh: string;
  url: string;
  noteEn: string;
  noteKh: string;
  checkedAt: string;
}

export interface Basket {
  amountMinor: number;
  currency: Currency;
}

export interface UserContext {
  paymentMethods: string[]; // methods the user has; empty = not specified
  isNewCustomer: boolean | null; // null = not specified
  hasMembership: boolean | null;
}

export interface Filters {
  query: string;
  providers: Provider[];
  cuisines: string[];
  types: DealType[];
  paymentMethods: string[];
  maxMinimumSpendMinor: number | null; // budget, in basket currency
  onlyEligible: boolean;
  includeUnverified: boolean;
}

export type Applicability =
  | 'applies'
  | 'below_minimum'
  | 'currency_mismatch'
  | 'not_eligible'
  | 'eligibility_unknown'
  | 'not_active'
  | 'not_immediate'; // membership / chance-based: not an immediate food saving

export interface Evaluation {
  dealId: string;
  applicability: Applicability;
  /** Guaranteed saving in basket currency minor units; null if it cannot be computed. */
  savingMinor: number | null;
  /** Upper bound when the offer is "up to" or cap unknown; null otherwise. */
  maxSavingMinor: number | null;
  guaranteed: boolean;
  /** Machine keys for assumptions shown to the user, e.g. 'fees_unknown','cap_unknown','up_to','no_stacking'. */
  assumptions: string[];
}

export type EffectiveStatus = 'active' | 'upcoming' | 'expired' | 'unverified' | 'stale';

// Functions agent B must export from src/domain/index.ts:
//   effectiveStatus(deal: Deal, now: Date): EffectiveStatus   (stale = verified but checkedAt > 7 days old)
//   evaluateDeal(deal: Deal, basket: Basket, user: UserContext, now: Date): Evaluation
//   filterDeals(deals: Deal[], filters: Filters, user: UserContext, now: Date): Deal[]
//   rankDeals(deals: Deal[], basket: Basket, user: UserContext, now: Date): { deal: Deal; evaluation: Evaluation }[]
//   safeExternalUrl(url: string | null): string | null   (https + allowlist only)
//   formatMoney(minor: number, currency: Currency): string
//   defaultFilters(): Filters
//   validateDeals(raw: unknown): Deal[]   (drops malformed records, never throws)
