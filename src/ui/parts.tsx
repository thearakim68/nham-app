import { useEffect, useRef, useState } from 'react';
import { formatMoney, safeExternalUrl } from '../domain';
import type { Basket, Deal, EffectiveStatus, Evaluation, SourceEntry } from '../domain/types';
import {
  assumptionLabel, fmt, formatDate, paymentLabel, providerLabel, reasonLabel, statusLabel, typeLabel,
  type Lang, type Strings,
} from './i18n';

export interface Row {
  deal: Deal;
  evaluation: Evaluation;
  status: EffectiveStatus;
}

export function Logo({ size = 40 }: { size?: number }) {
  // Original mark: a lime bowl with chopsticks and a discount "tag" notch.
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      <rect x="1" y="1" width="46" height="46" rx="14" fill="#14140F" />
      <path d="M9 24h30a15 15 0 0 1-30 0z" fill="#C6F432" />
      <path d="M17 39h14" stroke="#C6F432" strokeWidth="3" strokeLinecap="round" />
      <path d="M20 21 31 8M26 21l9-11" stroke="#FAF6EC" strokeWidth="2.5" strokeLinecap="round" />
      <circle cx="17" cy="29" r="2.2" fill="#14140F" />
    </svg>
  );
}

function Heart({ on }: { on: boolean }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path
        d="M12 20.5s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.6a4.3 4.3 0 0 1 7.5 2.7c0 5.6-7.5 10.2-7.5 10.2z"
        fill={on ? '#14140F' : 'none'} stroke="#14140F" strokeWidth="2" strokeLinejoin="round"
      />
    </svg>
  );
}

export function title(deal: Deal, lang: Lang): string {
  const primary = lang === 'km' ? deal.titleKh : deal.titleEn;
  return primary || deal.titleEn || deal.titleKh || deal.id;
}

function validity(deal: Deal, s: Strings, lang: Lang): string {
  const a = formatDate(deal.startsAt, lang);
  const b = formatDate(deal.endsAt, lang);
  if (a && b) return `${a} – ${b}`;
  if (b) return `${s.until} ${b}`;
  if (a) return `${s.from} ${a}`;
  return s.datesUnknown;
}

type SavingKind = 'sure' | 'soft' | 'na' | 'none';

function saving(row: Row, basket: Basket, s: Strings): { kind: SavingKind; text: string } {
  const e = row.evaluation;
  if (e.applicability === 'not_immediate') return { kind: 'none', text: '' };
  if (basket.amountMinor <= 0) return { kind: 'na', text: s.enterBasket };
  if (e.applicability !== 'applies' && e.applicability !== 'eligibility_unknown') return { kind: 'none', text: '' };
  if (e.guaranteed && e.savingMinor !== null) {
    return { kind: 'sure', text: fmt(s.save, formatMoney(e.savingMinor, basket.currency)) };
  }
  if (e.maxSavingMinor !== null) {
    return { kind: 'soft', text: fmt(s.upTo, formatMoney(e.maxSavingMinor, basket.currency)) };
  }
  if (e.savingMinor !== null && row.deal.upTo) {
    return { kind: 'soft', text: fmt(s.upTo, formatMoney(e.savingMinor, basket.currency)) };
  }
  return { kind: 'na', text: s.cantCalc };
}

function SavingLine({ row, basket, s }: { row: Row; basket: Basket; s: Strings }) {
  const sv = saving(row, basket, s);
  if (sv.kind === 'none') return null;
  return (
    <p className={`nham-saving ${sv.kind}`} data-testid="deal-saving">
      <span>{sv.text}</span>
    </p>
  );
}

interface CardProps {
  row: Row;
  basket: Basket;
  s: Strings;
  lang: Lang;
  fav: boolean;
  onFav: (id: string) => void;
  onOpen: (id: string) => void;
}

export function DealCard({ row, basket, s, lang, fav, onFav, onOpen }: CardProps) {
  const { deal, evaluation, status } = row;
  return (
    <article className={`nham-card${status === 'active' ? '' : ' dim'}`} data-testid="deal-card" data-deal-id={deal.id} data-status={status}>
      <div className="nham-card-top">
        <div className="nham-card-meta">
          <span className={`nham-badge ${status}`} data-testid="status-badge">{statusLabel(s, status)}</span>
          <span className="nham-pill">{providerLabel(s, deal.provider)}</span>
          {deal.chanceBased ? <span className="nham-pill">{s.chance}</span> : <span className="nham-pill">{typeLabel(s, deal.type)}</span>}
        </div>
        <button
          type="button" className="nham-fav" data-testid="fav-toggle" aria-pressed={fav}
          aria-label={fav ? s.favRemove : s.favAdd} title={fav ? s.favRemove : s.favAdd}
          onClick={() => onFav(deal.id)}
        >
          <Heart on={fav} />
        </button>
      </div>
      <h3 className="nham-card-title">{title(deal, lang)}</h3>
      {deal.merchant ? <p className="nham-sub">{deal.merchant}</p> : null}
      <SavingLine row={row} basket={basket} s={s} />
      <p className="nham-reason" data-testid="deal-reason">{reasonLabel(s, evaluation.applicability)}</p>
      <p className="nham-sub">{s.valid}: {validity(deal, s, lang)}</p>
      <p className="nham-sub">{s.checked}: {formatDate(deal.checkedAt, lang) ?? s.unknown}</p>
      <button type="button" className="nham-btn primary block" data-testid="deal-open" onClick={() => onOpen(deal.id)}>
        {s.details}
      </button>
    </article>
  );
}

async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall through to legacy path */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

function triState(v: boolean | null, s: Strings): string {
  return v === null ? s.unknown : v ? s.yes : s.no;
}

interface DetailProps {
  row: Row;
  basket: Basket;
  s: Strings;
  lang: Lang;
  fav: boolean;
  onFav: (id: string) => void;
  onClose: () => void;
}

export function DealDetail({ row, basket, s, lang, fav, onFav, onClose }: DetailProps) {
  const { deal, evaluation, status } = row;
  const [copyState, setCopyState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const closeRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  const sourceHref = safeExternalUrl(deal.sourceUrl);
  const checkoutHref = safeExternalUrl(deal.checkoutUrl);
  const money = (v: number | null) => (v === null ? s.unknown : formatMoney(v, deal.currency));
  const discount =
    deal.percent !== null ? `${deal.percent}%` : deal.discountMinor !== null ? formatMoney(deal.discountMinor, deal.currency) : s.unknown;
  const titleId = `nham-detail-${deal.id}`;

  return (
    <div className="nham-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="nham-sheet" role="dialog" aria-modal="true" aria-labelledby={titleId} data-testid="deal-detail">
        <div className="nham-sheet-head">
          <div className="nham-card-meta">
            <span className={`nham-badge ${status}`}>{statusLabel(s, status)}</span>
            <span className="nham-pill">{providerLabel(s, deal.provider)}</span>
            <span className="nham-pill">{deal.chanceBased ? s.chance : typeLabel(s, deal.type)}</span>
          </div>
          <button ref={closeRef} type="button" className="nham-close" aria-label={s.close} data-testid="detail-close" onClick={onClose}>
            ✕
          </button>
        </div>
        <h2 className="nham-sheet-title" id={titleId}>{title(deal, lang)}</h2>
        {deal.merchant ? <p className="nham-sub">{deal.merchant}</p> : null}
        <SavingLine row={row} basket={basket} s={s} />
        <p className="nham-reason">{reasonLabel(s, evaluation.applicability)}</p>

        {deal.code !== null ? (
          <div className="nham-panel">
            <span className="nham-group-title">{s.dCode}</span>
            <div className="nham-code">
              <code>{deal.code}</code>
              <button
                type="button" className="nham-btn primary" data-testid="copy-code"
                onClick={() => {
                  const code = deal.code;
                  if (code === null) return;
                  void copyText(code).then((ok) => setCopyState(ok ? 'ok' : 'fail'));
                }}
              >
                {s.copyCode}
              </button>
            </div>
            <p className="nham-hint" role="status" aria-live="polite" data-testid="copy-status">
              {copyState === 'ok' ? s.copied : copyState === 'fail' ? s.copyFailed : ''}
            </p>
          </div>
        ) : null}

        <dl className="nham-dl">
          <div><dt>{s.dDiscount}</dt><dd>{discount}{deal.upTo ? ` (${fmt(s.upTo, discount)})` : ''}</dd></div>
          <div><dt>{s.dMinSpend}</dt><dd>{money(deal.minimumSpendMinor)}</dd></div>
          <div><dt>{s.dCap}</dt><dd>{money(deal.capMinor)}</dd></div>
          <div>
            <dt>{s.dPayments}</dt>
            <dd>{deal.paymentMethods.length ? deal.paymentMethods.map((m) => paymentLabel(s, m)).join(', ') : s.dPaymentsUnknown}</dd>
          </div>
          <div><dt>{s.dNewCustomer}</dt><dd>{triState(deal.newCustomerOnly, s)}</dd></div>
          <div><dt>{s.dMembership}</dt><dd>{triState(deal.membershipRequired, s)}</dd></div>
          <div><dt>{s.dDates}</dt><dd>{validity(deal, s, lang)}</dd></div>
          {deal.geography ? <div><dt>{s.dArea}</dt><dd>{deal.geography}</dd></div> : null}
          <div><dt>{s.checked}</dt><dd data-testid="checked-at">{formatDate(deal.checkedAt, lang) ?? s.unknown}</dd></div>
        </dl>

        <section className="nham-group">
          <h3 className="nham-group-title">{s.dEligibility}</h3>
          <p className="nham-pre">{deal.eligibilityNotes.trim() ? deal.eligibilityNotes : s.dNoNotes}</p>
        </section>

        <section className="nham-group">
          <h3 className="nham-group-title">{s.dAssumptions}</h3>
          {evaluation.assumptions.length ? (
            <ul className="nham-list" data-testid="assumptions">
              {evaluation.assumptions.map((k) => <li key={k}>{assumptionLabel(s, k)}</li>)}
            </ul>
          ) : (
            <p>{s.dNoAssumptions}</p>
          )}
        </section>

        <p className="nham-notice" data-testid="final-price-note">{s.finalPrice}</p>

        <div className="nham-actions">
          {checkoutHref !== null ? (
            <a className="nham-btn primary block" data-testid="checkout-link" href={checkoutHref} target="_blank" rel="noopener noreferrer">
              {s.continueProvider} ↗
            </a>
          ) : null}
          {sourceHref !== null ? (
            <a className="nham-btn block" data-testid="source-link" href={sourceHref} target="_blank" rel="noopener noreferrer">
              {s.officialSource} ↗
            </a>
          ) : (
            <p className="nham-notice" data-testid="source-link">{s.officialSource}: {s.sourceUnavailable}</p>
          )}
          <button type="button" className="nham-btn block" aria-pressed={fav} onClick={() => onFav(deal.id)}>
            <Heart on={fav} /> {fav ? s.favRemove : s.favAdd}
          </button>
        </div>
      </div>
    </div>
  );
}

export function SourceList({ sources, s, lang }: { sources: SourceEntry[]; s: Strings; lang: Lang }) {
  return (
    <section className="nham-section" data-testid="source-directory">
      <h2 className="nham-section-title">{s.sourcesTitle}</h2>
      <p className="nham-hint">{s.sourcesIntro}</p>
      {sources.length === 0 ? <p className="nham-hint">{s.emptySourcesTitle}</p> : null}
      <div className="nham-grid">
        {sources.map((src) => {
          const href = safeExternalUrl(src.url);
          const name = (lang === 'km' ? src.nameKh : src.nameEn) || src.nameEn || src.nameKh;
          const note = (lang === 'km' ? src.noteKh : src.noteEn) || src.noteEn || src.noteKh;
          return (
            <div className="nham-source" key={src.id} data-testid="source-entry">
              <div className="nham-card-meta"><span className="nham-pill">{providerLabel(s, src.provider)}</span></div>
              <p className="nham-source-name">{name}</p>
              {note ? <p className="nham-sub">{note}</p> : null}
              <p className="nham-sub">{s.checked}: {formatDate(src.checkedAt, lang) ?? s.unknown}</p>
              {href !== null ? (
                <a className="nham-btn primary" href={href} target="_blank" rel="noopener noreferrer" data-testid="source-entry-link">
                  {s.visit} ↗
                </a>
              ) : (
                <p className="nham-hint">{s.sourceUnavailable}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
