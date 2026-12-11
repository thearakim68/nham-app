import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { defaultFilters, effectiveStatus, evaluateDeal, filterDeals, rankDeals } from '../domain';
import type { Basket, Currency, Deal, DealType, Filters, Provider, SourceEntry, UserContext } from '../domain/types';
import { STRINGS, formatDate, paymentLabel, providerLabel, typeLabel, type Lang } from './i18n';
import { DealCard, DealDetail, Logo, SourceList, type Row } from './parts';
import { loadFavorites, loadLang, loadPrefs, saveFavorites, saveLang, savePrefs } from './storage';
import './styles.css';

type Tab = 'deals' | 'saved' | 'sources';

/** Parse a user-typed amount to integer minor units without float maths. USD -> cents, KHR -> riel. */
export function parseMinor(text: string, currency: Currency): number | null {
  const cleaned = text.replace(/[\s,_]/g, '');
  if (cleaned === '') return null;
  const m = /^(\d{1,9})(?:\.(\d*))?$/.exec(cleaned);
  if (!m) return null;
  const whole = parseInt(m[1] ?? '0', 10);
  if (currency === 'KHR') return whole;
  const frac = ((m[2] ?? '') + '00').slice(0, 2);
  return whole * 100 + parseInt(frac, 10);
}

function toggle<T>(list: T[], item: T): T[] {
  return list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
}

function uniq<T>(items: T[]): T[] {
  return Array.from(new Set(items));
}

function Chip(props: { on: boolean; onClick: () => void; children: ReactNode; testid?: string }) {
  return (
    <button type="button" className="nham-chip" aria-pressed={props.on} onClick={props.onClick} data-testid={props.testid}>
      {props.children}
    </button>
  );
}

function Group(props: { title: string; children: ReactNode }) {
  return (
    <div className="nham-group">
      <span className="nham-group-title">{props.title}</span>
      <div className="nham-chips">{props.children}</div>
    </div>
  );
}

function isSeparate(row: Row): boolean {
  return row.evaluation.applicability === 'not_immediate' || row.deal.type === 'membership' || row.deal.chanceBased;
}

export default function Root(props: { deals: Deal[]; sources: SourceEntry[] }) {
  const { deals, sources } = props;
  const [now] = useState(() => new Date());
  const [lang, setLang] = useState<Lang>(() => loadLang());
  const [tab, setTab] = useState<Tab>('deals');
  const [favorites, setFavorites] = useState<string[]>(() => loadFavorites());
  const [prefs, setPrefs] = useState(() => loadPrefs());
  const [amountText, setAmountText] = useState('');
  const [budgetText, setBudgetText] = useState('');
  const [filters, setFilters] = useState<Filters>(() => defaultFilters());
  const [showFilters, setShowFilters] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);

  const s = STRINGS[lang];
  const user: UserContext = prefs.user;
  const currency = prefs.currency;

  useEffect(() => {
    saveLang(lang);
    document.documentElement.lang = lang;
  }, [lang]);
  useEffect(() => saveFavorites(favorites), [favorites]);
  useEffect(() => savePrefs(prefs), [prefs]);

  const basket: Basket = useMemo(
    () => ({ amountMinor: parseMinor(amountText, currency) ?? 0, currency }),
    [amountText, currency],
  );

  const activeFilters: Filters = useMemo(
    () => ({ ...filters, maxMinimumSpendMinor: parseMinor(budgetText, currency) }),
    [filters, budgetText, currency],
  );

  const options = useMemo(() => {
    const cuisines: string[] = [];
    const payments: string[] = [];
    for (const d of deals) {
      if (d.cuisine) cuisines.push(d.cuisine);
      payments.push(...d.paymentMethods);
    }
    return {
      providers: uniq(deals.map((d) => d.provider)),
      types: uniq(deals.map((d) => d.type)),
      cuisines: uniq(cuisines).sort(),
      payments: uniq(payments).sort(),
    };
  }, [deals]);

  const toRows = useCallback(
    (list: Deal[]): Row[] =>
      rankDeals(list, basket, user, now).map((r) => ({
        deal: r.deal,
        evaluation: r.evaluation,
        status: effectiveStatus(r.deal, now),
      })),
    [basket, user, now],
  );

  const rows = useMemo(() => toRows(filterDeals(deals, activeFilters, user, now)), [deals, activeFilters, user, now, toRows]);
  const immediate = rows.filter((r) => !isSeparate(r));
  const separate = rows.filter(isSeparate);

  const hasActiveVerified = useMemo(
    () => deals.some((d) => d.status === 'verified' && effectiveStatus(d, now) === 'active'),
    [deals, now],
  );

  const savedRows = useMemo(() => {
    const favDeals = deals.filter((d) => favorites.includes(d.id));
    const ranked = toRows(favDeals);
    // rankDeals may drop records; saved offers must still be listed, so add any it left out.
    const seen = new Set(ranked.map((r) => r.deal.id));
    const rest: Row[] = favDeals
      .filter((d) => !seen.has(d.id))
      .map((d) => ({ deal: d, evaluation: evaluateDeal(d, basket, user, now), status: effectiveStatus(d, now) }));
    return [...ranked, ...rest];
  }, [deals, favorites, toRows, basket, user, now]);

  const openRow: Row | null = useMemo(() => {
    if (openId === null) return null;
    const d = deals.find((x) => x.id === openId);
    if (!d) return null;
    return { deal: d, evaluation: evaluateDeal(d, basket, user, now), status: effectiveStatus(d, now) };
  }, [openId, deals, basket, user, now]);

  const onFav = useCallback((id: string) => setFavorites((f) => toggle(f, id)), []);
  const onClose = useCallback(() => setOpenId(null), []);
  const setUser = (patch: Partial<UserContext>) => setPrefs((p) => ({ ...p, user: { ...p.user, ...patch } }));
  const setF = (patch: Partial<Filters>) => setFilters((f) => ({ ...f, ...patch }));

  const lastChecked = useMemo(() => {
    const all = [...deals.map((d) => d.checkedAt), ...sources.map((x) => x.checkedAt)]
      .filter((x) => !Number.isNaN(new Date(x).getTime()))
      .sort((a, b) => new Date(a).getTime() - new Date(b).getTime());
    return all.length ? formatDate(all[all.length - 1] ?? null, lang) : null;
  }, [deals, sources, lang]);

  const savedCount = deals.filter((d) => favorites.includes(d.id)).length;

  const cards = (list: Row[]) => (
    <div className="nham-grid">
      {list.map((r) => (
        <DealCard key={r.deal.id} row={r} basket={basket} s={s} lang={lang} fav={favorites.includes(r.deal.id)} onFav={onFav} onOpen={setOpenId} />
      ))}
    </div>
  );

  const clearAll = () => {
    setFilters(defaultFilters());
    setBudgetText('');
  };

  return (
    <div className={`nham lang-${lang}`} lang={lang}>
      <header className="nham-header">
        <div className="nham-col nham-header-row">
          <div className="nham-brand">
            <Logo />
            <h1 className="nham-wordmark">NHAM</h1>
          </div>
          <button
            type="button" className="nham-lang" data-testid="lang-toggle" data-lang={lang} aria-label={s.langToggleLabel}
            onClick={() => setLang(lang === 'km' ? 'en' : 'km')}
          >
            <span className={lang === 'km' ? 'on' : ''}>ខ្មែរ</span> / <span className={lang === 'en' ? 'on' : ''}>EN</span>
          </button>
        </div>
      </header>

      <div className="nham-col">
        <p className="nham-tagline" style={{ paddingTop: 10 }}>{s.tagline}</p>
        <nav className="nham-tabs" role="tablist">
          <button type="button" role="tab" className="nham-tab" aria-selected={tab === 'deals'} data-testid="tab-deals" onClick={() => setTab('deals')}>
            {s.tabDeals}
          </button>
          <button type="button" role="tab" className="nham-tab" aria-selected={tab === 'saved'} data-testid="tab-saved" onClick={() => setTab('saved')}>
            {s.tabSaved}
            {savedCount > 0 ? <span className="nham-count">{savedCount}</span> : null}
          </button>
          <button type="button" role="tab" className="nham-tab" aria-selected={tab === 'sources'} data-testid="tab-sources" onClick={() => setTab('sources')}>
            {s.tabSources}
          </button>
        </nav>
      </div>

      <main className="nham-col nham-main">
        {tab !== 'sources' ? (
          <section className="nham-panel">
            <label className="nham-label" htmlFor="nham-basket">{s.basketLabel}</label>
            <div className="nham-row">
              <input
                id="nham-basket" className="nham-input" data-testid="basket-input" type="text"
                inputMode={currency === 'USD' ? 'decimal' : 'numeric'} autoComplete="off"
                placeholder={currency === 'USD' ? s.basketPlaceholder : '40000'}
                value={amountText} onChange={(e) => setAmountText(e.target.value)}
              />
              <select
                className="nham-select" data-testid="currency-select" aria-label={s.currencyLabel} value={currency}
                onChange={(e) => {
                  const c: Currency = e.target.value === 'KHR' ? 'KHR' : 'USD';
                  // Never convert: switching currency clears typed amounts instead of reinterpreting them.
                  setAmountText('');
                  setBudgetText('');
                  setPrefs((p) => ({ ...p, currency: c }));
                }}
              >
                <option value="USD">{s.usd}</option>
                <option value="KHR">{s.khr}</option>
              </select>
            </div>
            <p className="nham-hint">{s.basketHint}</p>
          </section>
        ) : null}

        {tab === 'deals' ? (
          <>
            <section className="nham-panel">
              <label className="nham-sr" htmlFor="nham-search">{s.searchLabel}</label>
              <input
                id="nham-search" className="nham-input" data-testid="search-input" type="search" autoComplete="off"
                placeholder={s.searchPlaceholder} value={filters.query} onChange={(e) => setF({ query: e.target.value })}
              />
              <div className="nham-chips">
                <Chip on={filters.onlyEligible} onClick={() => setF({ onlyEligible: !filters.onlyEligible })} testid="toggle-only-eligible">
                  {s.fOnlyEligible}
                </Chip>
                <Chip on={filters.includeUnverified} onClick={() => setF({ includeUnverified: !filters.includeUnverified })} testid="toggle-include-unverified">
                  {s.fIncludeUnverified}
                </Chip>
              </div>
              <button type="button" className="nham-btn" data-testid="filters-toggle" aria-expanded={showFilters} onClick={() => setShowFilters((v) => !v)}>
                {showFilters ? s.hideFilters : s.showFilters}
              </button>

              {showFilters ? (
                <div data-testid="filters-panel">
                  {options.providers.length > 0 ? (
                    <Group title={s.fProvider}>
                      {options.providers.map((p: Provider) => (
                        <Chip key={p} on={filters.providers.includes(p)} onClick={() => setF({ providers: toggle(filters.providers, p) })} testid={`chip-provider-${p}`}>
                          {providerLabel(s, p)}
                        </Chip>
                      ))}
                    </Group>
                  ) : null}
                  {options.cuisines.length > 0 ? (
                    <Group title={s.fCuisine}>
                      {options.cuisines.map((c) => (
                        <Chip key={c} on={filters.cuisines.includes(c)} onClick={() => setF({ cuisines: toggle(filters.cuisines, c) })} testid={`chip-cuisine-${c}`}>
                          {c}
                        </Chip>
                      ))}
                    </Group>
                  ) : null}
                  {options.types.length > 0 ? (
                    <Group title={s.fType}>
                      {options.types.map((t: DealType) => (
                        <Chip key={t} on={filters.types.includes(t)} onClick={() => setF({ types: toggle(filters.types, t) })} testid={`chip-type-${t}`}>
                          {typeLabel(s, t)}
                        </Chip>
                      ))}
                    </Group>
                  ) : null}
                  {options.payments.length > 0 ? (
                    <Group title={s.fPayment}>
                      {options.payments.map((m) => (
                        <Chip key={m} on={filters.paymentMethods.includes(m)} onClick={() => setF({ paymentMethods: toggle(filters.paymentMethods, m) })} testid={`chip-payment-${m}`}>
                          {paymentLabel(s, m)}
                        </Chip>
                      ))}
                    </Group>
                  ) : null}
                  <div className="nham-group">
                    <label className="nham-group-title" htmlFor="nham-budget">{s.fBudget} ({currency})</label>
                    <input
                      id="nham-budget" className="nham-input" data-testid="budget-input" type="text"
                      inputMode={currency === 'USD' ? 'decimal' : 'numeric'} autoComplete="off"
                      placeholder={s.fBudgetPlaceholder} value={budgetText} onChange={(e) => setBudgetText(e.target.value)}
                    />
                  </div>
                  <Group title={`${s.fAboutMe} — ${s.fNewCustomer}`}>
                    <Chip on={user.isNewCustomer === true} onClick={() => setUser({ isNewCustomer: true })} testid="new-customer-yes">{s.yes}</Chip>
                    <Chip on={user.isNewCustomer === false} onClick={() => setUser({ isNewCustomer: false })} testid="new-customer-no">{s.no}</Chip>
                    <Chip on={user.isNewCustomer === null} onClick={() => setUser({ isNewCustomer: null })} testid="new-customer-unspecified">{s.unspecified}</Chip>
                  </Group>
                  <Group title={s.fAboutMe}>
                    <Chip on={user.hasMembership === true} onClick={() => setUser({ hasMembership: user.hasMembership === true ? null : true })} testid="toggle-membership">
                      {s.fHasMembership}
                    </Chip>
                  </Group>
                  {options.payments.filter((m) => m !== 'any').length > 0 ? (
                    <Group title={s.fMyPayments}>
                      {options.payments.filter((m) => m !== 'any').map((m) => (
                        <Chip key={m} on={user.paymentMethods.includes(m)} onClick={() => setUser({ paymentMethods: toggle(user.paymentMethods, m) })} testid={`chip-my-payment-${m}`}>
                          {paymentLabel(s, m)}
                        </Chip>
                      ))}
                    </Group>
                  ) : null}
                  <button type="button" className="nham-linkbtn" data-testid="clear-filters" onClick={clearAll}>{s.clearFilters}</button>
                </div>
              ) : null}
            </section>

            {!hasActiveVerified ? (
              <div className="nham-empty" data-testid="empty-state">
                <Logo size={48} />
                <h2>{s.emptyNoActiveTitle}</h2>
                <p>{s.emptyNoActiveBody}</p>
              </div>
            ) : rows.length === 0 ? (
              <div className="nham-empty" data-testid="empty-state">
                <h2>{s.emptyNoMatchTitle}</h2>
                <p>{s.emptyNoMatchBody}</p>
                <button type="button" className="nham-btn primary" onClick={clearAll}>{s.clearFilters}</button>
              </div>
            ) : null}

            {immediate.length > 0 ? (
              <section className="nham-section" data-testid="section-immediate">
                <h2 className="nham-section-title">{s.secImmediate}</h2>
                {cards(immediate)}
              </section>
            ) : null}

            {separate.length > 0 ? (
              <section className="nham-section" data-testid="section-other">
                <h2 className="nham-section-title">{s.secOther}</h2>
                <p className="nham-hint">{s.secOtherNote}</p>
                {cards(separate)}
              </section>
            ) : null}

            {!hasActiveVerified ? <SourceList sources={sources} s={s} lang={lang} /> : null}
          </>
        ) : null}

        {tab === 'saved' ? (
          savedRows.length === 0 ? (
            <div className="nham-empty" data-testid="empty-state">
              <h2>{s.emptySavedTitle}</h2>
              <p>{s.emptySavedBody}</p>
            </div>
          ) : (
            <>
              {savedRows.some((r) => !isSeparate(r)) ? (
                <section className="nham-section">
                  <h2 className="nham-section-title">{s.secImmediate}</h2>
                  {cards(savedRows.filter((r) => !isSeparate(r)))}
                </section>
              ) : null}
              {savedRows.some(isSeparate) ? (
                <section className="nham-section">
                  <h2 className="nham-section-title">{s.secOther}</h2>
                  <p className="nham-hint">{s.secOtherNote}</p>
                  {cards(savedRows.filter(isSeparate))}
                </section>
              ) : null}
            </>
          )
        ) : null}

        {tab === 'sources' ? <SourceList sources={sources} s={s} lang={lang} /> : null}

        <footer className="nham-footer" data-testid="footer-disclaimer">
          <p>{s.footer1}</p>
          <p>{s.footer2}</p>
          {lastChecked ? <p>{s.checked}: {lastChecked}</p> : null}
          <p>{s.finalPrice}</p>
        </footer>
      </main>

      {openRow !== null ? (
        <DealDetail row={openRow} basket={basket} s={s} lang={lang} fav={favorites.includes(openRow.deal.id)} onFav={onFav} onClose={onClose} />
      ) : null}
    </div>
  );
}
