export type Lang = 'en' | 'km';

const en = {
  appName: 'NHAM',
  tagline: 'Real food deals in Cambodia, with sources.',
  langToggleLabel: 'Switch language',
  tabDeals: 'Deals',
  tabSaved: 'Saved',
  tabSources: 'Sources',
  basketLabel: 'Your basket total',
  basketPlaceholder: 'e.g. 12.50',
  basketHint: 'Enter your basket total to see what you could save. NHAM never converts between currencies.',
  currencyLabel: 'Currency',
  searchLabel: 'Search',
  searchPlaceholder: 'Search deals, restaurants or codes',
  filters: 'Filters',
  showFilters: 'Show filters',
  hideFilters: 'Hide filters',
  clearFilters: 'Clear filters',
  fProvider: 'Provider',
  fCuisine: 'Cuisine',
  fType: 'Deal type',
  fPayment: 'Payment method',
  fBudget: 'Minimum spend no higher than',
  fBudgetPlaceholder: 'Any',
  fAboutMe: 'About me',
  fNewCustomer: 'Am I a new customer?',
  yes: 'Yes',
  no: 'No',
  unspecified: 'Not specified',
  fHasMembership: 'I have a membership',
  fMyPayments: 'Payment methods I have',
  fOnlyEligible: 'Only deals I am eligible for',
  fIncludeUnverified: 'Include unverified offers',
  stActive: 'Active',
  stUpcoming: 'Upcoming',
  stExpired: 'Expired',
  stUnverified: 'Unverified',
  stStale: 'Needs re-check',
  save: 'Save {x}',
  upTo: 'Up to {x} — not guaranteed',
  cantCalc: "Savings can't be calculated",
  enterBasket: 'Enter your basket total to calculate savings',
  rApplies: 'Applies to your basket',
  rBelowMin: 'Your basket is below the minimum spend',
  rCurrency: 'This offer is in a different currency. No conversion is done.',
  rNotEligible: 'You do not appear to be eligible',
  rEligUnknown: 'Eligibility is unclear. Check the conditions.',
  rNotActive: 'Not active right now',
  rNotImmediate: 'Not an immediate saving on food',
  secImmediate: 'Savings on your order',
  secOther: 'Memberships & chance-based rewards',
  secOtherNote: 'These are not immediate savings on food, so they are never ranked with the deals above.',
  valid: 'Valid',
  from: 'From',
  until: 'Until',
  datesUnknown: 'Dates not stated',
  checked: 'Checked',
  details: 'Details',
  favAdd: 'Save offer',
  favRemove: 'Remove from saved',
  close: 'Close',
  dEligibility: 'Conditions',
  dNoNotes: 'No conditions stated by the source.',
  dAssumptions: 'What we assumed',
  dNoAssumptions: 'No assumptions.',
  dMinSpend: 'Minimum spend',
  dCap: 'Maximum discount',
  dDiscount: 'Discount',
  dPayments: 'Payment methods',
  dPaymentsUnknown: 'Not stated',
  dDates: 'Validity',
  dArea: 'Area',
  dCode: 'Promo code',
  dNewCustomer: 'New customers only',
  dMembership: 'Membership required',
  unknown: 'Unknown',
  none: 'None',
  copyCode: 'Copy code',
  copied: 'Code copied',
  copyFailed: 'Could not copy. Please copy the code by hand.',
  officialSource: 'Official source',
  sourceUnavailable: 'Source link is not available',
  continueProvider: 'Continue to provider',
  finalPrice: 'Final price is confirmed by the provider at checkout. NHAM does not take orders or payments.',
  aFees: 'Delivery and service fees are unknown and not included.',
  aCap: 'The source does not state a maximum discount.',
  aUpTo: 'The source says "up to", so the real discount may be lower.',
  aNoStack: 'Not combined with any other offer.',
  aOther: 'Other assumption: {x}',
  emptyNoActiveTitle: 'No verified active deals right now',
  emptyNoActiveBody: 'We only show offers we have checked against an official source. Until then, check the official sources below yourself.',
  emptyNoMatchTitle: 'No deals match',
  emptyNoMatchBody: 'Try clearing a filter or changing your search.',
  emptySavedTitle: 'Nothing saved yet',
  emptySavedBody: 'Tap the heart on a deal to keep it here. Saved offers stay on this device only.',
  emptySourcesTitle: 'No sources listed yet',
  sourcesTitle: 'Source directory',
  sourcesIntro: 'Official places to check current offers yourself.',
  visit: 'Open',
  footer1: 'NHAM is independent and is not affiliated with, or endorsed by, any provider, restaurant or bank.',
  footer2: 'Offers are short summaries of public sources, each with a link to the source and the date we checked it. Always confirm with the provider.',
  pFoodpanda: 'foodpanda',
  pGrab: 'Grab',
  pEgets: 'E-GetS',
  pWownow: 'WOWNOW',
  pOther: 'Other',
  pBank: 'Bank',
  pDirectory: 'Directory',
  tFixed: 'Fixed amount',
  tPercent: 'Percent off',
  tBogo: 'Buy 1 get 1',
  tFreeDelivery: 'Free delivery',
  tMembership: 'Membership',
  tOther: 'Other',
  chance: 'Chance-based',
  pmAny: 'Any method',
  usd: 'USD ($)',
  khr: 'KHR (៛)',
};

export type Strings = typeof en;

const km: Strings = {
  appName: 'NHAM',
  tagline: 'ប្រូម៉ូសិនអាហារពិតប្រាកដនៅកម្ពុជា ភ្ជាប់ជាមួយប្រភព។',
  langToggleLabel: 'ប្តូរភាសា',
  tabDeals: 'ប្រូម៉ូសិន',
  tabSaved: 'បានរក្សាទុក',
  tabSources: 'ប្រភព',
  basketLabel: 'តម្លៃសរុបនៃការកុម្ម៉ង់របស់អ្នក',
  basketPlaceholder: 'ឧ. 12.50',
  basketHint: 'បញ្ចូលតម្លៃសរុបនៃការកុម្ម៉ង់ ដើម្បីមើលថាអ្នកអាចសន្សំបានប៉ុន្មាន។ NHAM មិនបម្លែងរូបិយប័ណ្ណទេ។',
  currencyLabel: 'រូបិយប័ណ្ណ',
  searchLabel: 'ស្វែងរក',
  searchPlaceholder: 'ស្វែងរកប្រូម៉ូសិន ហាង ឬកូដ',
  filters: 'តម្រង',
  showFilters: 'បង្ហាញតម្រង',
  hideFilters: 'លាក់តម្រង',
  clearFilters: 'សម្អាតតម្រង',
  fProvider: 'កម្មវិធីកុម្ម៉ង់',
  fCuisine: 'ប្រភេទម្ហូប',
  fType: 'ប្រភេទប្រូម៉ូសិន',
  fPayment: 'វិធីបង់ប្រាក់',
  fBudget: 'ចំណាយអប្បបរមាមិនលើស',
  fBudgetPlaceholder: 'មិនកំណត់',
  fAboutMe: 'អំពីខ្ញុំ',
  fNewCustomer: 'តើខ្ញុំជាអតិថិជនថ្មីឬ?',
  yes: 'មែន',
  no: 'មិនមែន',
  unspecified: 'មិនបញ្ជាក់',
  fHasMembership: 'ខ្ញុំមានសមាជិកភាព',
  fMyPayments: 'វិធីបង់ប្រាក់ដែលខ្ញុំមាន',
  fOnlyEligible: 'បង្ហាញតែប្រូម៉ូសិនដែលខ្ញុំអាចប្រើបាន',
  fIncludeUnverified: 'បង្ហាញទាំងប្រូម៉ូសិនដែលមិនទាន់ផ្ទៀងផ្ទាត់',
  stActive: 'កំពុងមានសុពលភាព',
  stUpcoming: 'នឹងចាប់ផ្តើមឆាប់ៗ',
  stExpired: 'ផុតកំណត់',
  stUnverified: 'មិនទាន់ផ្ទៀងផ្ទាត់',
  stStale: 'ត្រូវពិនិត្យឡើងវិញ',
  save: 'សន្សំបាន {x}',
  upTo: 'រហូតដល់ {x} — មិនធានាទេ',
  cantCalc: 'មិនអាចគណនាប្រាក់សន្សំបានទេ',
  enterBasket: 'បញ្ចូលតម្លៃសរុបនៃការកុម្ម៉ង់ ដើម្បីគណនាប្រាក់សន្សំ',
  rApplies: 'អាចប្រើជាមួយការកុម្ម៉ង់របស់អ្នកបាន',
  rBelowMin: 'តម្លៃកុម្ម៉ង់របស់អ្នកទាបជាងចំណាយអប្បបរមា',
  rCurrency: 'ប្រូម៉ូសិននេះគិតជារូបិយប័ណ្ណផ្សេង។ យើងមិនបម្លែងរូបិយប័ណ្ណទេ។',
  rNotEligible: 'អ្នកហាក់ដូចជាមិនមានសិទ្ធិប្រើប្រូម៉ូសិននេះទេ',
  rEligUnknown: 'មិនច្បាស់ថាអ្នកមានសិទ្ធិប្រើឬអត់។ សូមពិនិត្យលក្ខខណ្ឌ។',
  rNotActive: 'បច្ចុប្បន្នមិនទាន់មានសុពលភាពទេ',
  rNotImmediate: 'មិនមែនជាការសន្សំភ្លាមៗលើថ្លៃអាហារទេ',
  secImmediate: 'ការសន្សំលើការកុម្ម៉ង់របស់អ្នក',
  secOther: 'សមាជិកភាព និងរង្វាន់ផ្សងសំណាង',
  secOtherNote: 'ទាំងនេះមិនមែនជាការសន្សំភ្លាមៗលើថ្លៃអាហារទេ ដូច្នេះយើងមិនដាក់ចំណាត់ថ្នាក់ជាមួយប្រូម៉ូសិនខាងលើឡើយ។',
  valid: 'សុពលភាព',
  from: 'ចាប់ពី',
  until: 'រហូតដល់',
  datesUnknown: 'ប្រភពមិនបានបញ្ជាក់កាលបរិច្ឆេទ',
  checked: 'បានពិនិត្យ',
  details: 'មើលលម្អិត',
  favAdd: 'រក្សាទុកប្រូម៉ូសិន',
  favRemove: 'ដកចេញពីបញ្ជីរក្សាទុក',
  close: 'បិទ',
  dEligibility: 'លក្ខខណ្ឌ',
  dNoNotes: 'ប្រភពមិនបានបញ្ជាក់លក្ខខណ្ឌទេ។',
  dAssumptions: 'អ្វីដែលយើងបានសន្មត',
  dNoAssumptions: 'គ្មានការសន្មតទេ។',
  dMinSpend: 'ចំណាយអប្បបរមា',
  dCap: 'បញ្ចុះតម្លៃអតិបរមា',
  dDiscount: 'ការបញ្ចុះតម្លៃ',
  dPayments: 'វិធីបង់ប្រាក់',
  dPaymentsUnknown: 'មិនបានបញ្ជាក់',
  dDates: 'រយៈពេលសុពលភាព',
  dArea: 'តំបន់',
  dCode: 'កូដប្រូម៉ូសិន',
  dNewCustomer: 'សម្រាប់តែអតិថិជនថ្មី',
  dMembership: 'ត្រូវមានសមាជិកភាព',
  unknown: 'មិនដឹង',
  none: 'គ្មាន',
  copyCode: 'ចម្លងកូដ',
  copied: 'បានចម្លងកូដហើយ',
  copyFailed: 'ចម្លងមិនបានទេ។ សូមចម្លងកូដដោយដៃ។',
  officialSource: 'ប្រភពផ្លូវការ',
  sourceUnavailable: 'មិនមានតំណប្រភពទេ',
  continueProvider: 'បន្តទៅកាន់កម្មវិធីកុម្ម៉ង់',
  finalPrice: 'តម្លៃចុងក្រោយត្រូវបញ្ជាក់ដោយអ្នកផ្តល់សេវានៅពេលបង់ប្រាក់។ NHAM មិនទទួលការកុម្ម៉ង់ ឬការបង់ប្រាក់ទេ។',
  aFees: 'យើងមិនដឹងថ្លៃដឹកជញ្ជូន និងថ្លៃសេវាទេ ហើយមិនបានគិតបញ្ចូលឡើយ។',
  aCap: 'ប្រភពមិនបានបញ្ជាក់ពីចំនួនបញ្ចុះតម្លៃអតិបរមាទេ។',
  aUpTo: 'ប្រភពសរសេរថា «រហូតដល់» ដូច្នេះការបញ្ចុះតម្លៃជាក់ស្តែងអាចតិចជាងនេះ។',
  aNoStack: 'មិនបានគិតបូកបញ្ចូលជាមួយប្រូម៉ូសិនផ្សេងទៀតទេ។',
  aOther: 'ការសន្មតផ្សេងទៀត៖ {x}',
  emptyNoActiveTitle: 'បច្ចុប្បន្នមិនមានប្រូម៉ូសិនដែលបានផ្ទៀងផ្ទាត់ទេ',
  emptyNoActiveBody: 'យើងបង្ហាញតែប្រូម៉ូសិនដែលបានពិនិត្យផ្ទៀងផ្ទាត់ជាមួយប្រភពផ្លូវការប៉ុណ្ណោះ។ ក្នុងពេលនេះ សូមពិនិត្យប្រភពផ្លូវការខាងក្រោមដោយខ្លួនឯង។',
  emptyNoMatchTitle: 'រកមិនឃើញប្រូម៉ូសិនដែលត្រូវគ្នាទេ',
  emptyNoMatchBody: 'សូមសាកដកតម្រងខ្លះចេញ ឬប្តូរពាក្យស្វែងរក។',
  emptySavedTitle: 'មិនទាន់មានអ្វីរក្សាទុកទេ',
  emptySavedBody: 'ចុចរូបបេះដូងលើប្រូម៉ូសិន ដើម្បីរក្សាទុកនៅទីនេះ។ ប្រូម៉ូសិនដែលរក្សាទុកស្ថិតនៅលើឧបករណ៍នេះតែប៉ុណ្ណោះ។',
  emptySourcesTitle: 'មិនទាន់មានប្រភពក្នុងបញ្ជីទេ',
  sourcesTitle: 'បញ្ជីប្រភព',
  sourcesIntro: 'កន្លែងផ្លូវការដែលអ្នកអាចពិនិត្យមើលប្រូម៉ូសិនថ្មីៗដោយខ្លួនឯង។',
  visit: 'បើក',
  footer1: 'NHAM ជាគេហទំព័រឯករាជ្យ ហើយមិនមានទំនាក់ទំនង ឬការគាំទ្រពីកម្មវិធីកុម្ម៉ង់ ភោជនីយដ្ឋាន ឬធនាគារណាមួយឡើយ។',
  footer2: 'ប្រូម៉ូសិនទាំងនេះជាសេចក្តីសង្ខេបពីប្រភពសាធារណៈ ដោយមានភ្ជាប់តំណទៅប្រភព និងកាលបរិច្ឆេទដែលយើងបានពិនិត្យ។ សូមបញ្ជាក់ជាមួយអ្នកផ្តល់សេវាជានិច្ច។',
  pFoodpanda: 'foodpanda',
  pGrab: 'Grab',
  pEgets: 'E-GetS',
  pWownow: 'WOWNOW',
  pOther: 'ផ្សេងៗ',
  pBank: 'ធនាគារ',
  pDirectory: 'បញ្ជីប្រភព',
  tFixed: 'បញ្ចុះជាចំនួនទឹកប្រាក់',
  tPercent: 'បញ្ចុះជាភាគរយ',
  tBogo: 'ទិញ ១ ថែម ១',
  tFreeDelivery: 'ដឹកជញ្ជូនឥតគិតថ្លៃ',
  tMembership: 'សមាជិកភាព',
  tOther: 'ផ្សេងៗ',
  chance: 'ផ្សងសំណាង',
  pmAny: 'គ្រប់វិធីបង់ប្រាក់',
  usd: 'ដុល្លារ ($)',
  khr: 'រៀល (៛)',
};

export const STRINGS: Record<Lang, Strings> = { en, km };

export function fmt(template: string, x: string): string {
  return template.replace('{x}', x);
}

export function providerLabel(s: Strings, p: string): string {
  switch (p) {
    case 'foodpanda': return s.pFoodpanda;
    case 'grab': return s.pGrab;
    case 'egets': return s.pEgets;
    case 'wownow': return s.pWownow;
    case 'bank': return s.pBank;
    case 'directory': return s.pDirectory;
    default: return s.pOther;
  }
}

export function typeLabel(s: Strings, t: string): string {
  switch (t) {
    case 'fixed': return s.tFixed;
    case 'percent': return s.tPercent;
    case 'bogo': return s.tBogo;
    case 'free_delivery': return s.tFreeDelivery;
    case 'membership': return s.tMembership;
    default: return s.tOther;
  }
}

const PM: Record<string, string> = {
  aba: 'ABA', wing: 'Wing', acleda: 'ACLEDA', visa: 'Visa', mastercard: 'Mastercard',
  khqr: 'KHQR', truemoney: 'TrueMoney', pipay: 'Pi Pay',
};

export function paymentLabel(s: Strings, m: string): string {
  if (m === 'any') return s.pmAny;
  if (m === 'cash') return s === km ? 'សាច់ប្រាក់' : 'Cash';
  if (m === 'card') return s === km ? 'កាត' : 'Card';
  const known = PM[m];
  if (known) return known;
  return m.split('_').map((w) => (PM[w] ?? (w.length <= 3 ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))).join(' ');
}

export function assumptionLabel(s: Strings, key: string): string {
  switch (key) {
    case 'fees_unknown': return s.aFees;
    case 'cap_unknown': return s.aCap;
    case 'up_to': return s.aUpTo;
    case 'no_stacking': return s.aNoStack;
    default: return fmt(s.aOther, key.replace(/_/g, ' '));
  }
}

export function reasonLabel(s: Strings, a: string): string {
  switch (a) {
    case 'applies': return s.rApplies;
    case 'below_minimum': return s.rBelowMin;
    case 'currency_mismatch': return s.rCurrency;
    case 'not_eligible': return s.rNotEligible;
    case 'eligibility_unknown': return s.rEligUnknown;
    case 'not_active': return s.rNotActive;
    default: return s.rNotImmediate;
  }
}

export function statusLabel(s: Strings, st: string): string {
  switch (st) {
    case 'active': return s.stActive;
    case 'upcoming': return s.stUpcoming;
    case 'expired': return s.stExpired;
    case 'stale': return s.stStale;
    default: return s.stUnverified;
  }
}

/** Format an ISO instant as a calendar date in Asia/Phnom_Penh. */
export function formatDate(iso: string | null, lang: Lang): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  try {
    return new Intl.DateTimeFormat(lang === 'km' ? 'km-KH' : 'en-GB', {
      timeZone: 'Asia/Phnom_Penh', day: 'numeric', month: 'short', year: 'numeric',
    }).format(d);
  } catch {
    return iso.slice(0, 10);
  }
}
