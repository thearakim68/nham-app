import type { Currency, UserContext } from '../domain/types';
import type { Lang } from './i18n';

const K_FAV = 'nham.favorites.v1';
const K_LANG = 'nham.lang.v1';
const K_PREFS = 'nham.prefs.v1';

export interface Prefs {
  user: UserContext;
  currency: Currency;
}

export const DEFAULT_PREFS: Prefs = {
  user: { paymentMethods: [], isNewCustomer: null, hasMembership: null },
  currency: 'USD',
};

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key);
    return raw === null ? null : (JSON.parse(raw) as unknown);
  } catch {
    return null;
  }
}

function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode / quota): keep working in memory */
  }
}

export function loadFavorites(): string[] {
  const v = read(K_FAV);
  return Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];
}

export function saveFavorites(ids: string[]): void {
  write(K_FAV, ids);
}

export function loadLang(): Lang {
  const v = read(K_LANG);
  return v === 'en' || v === 'km' ? v : 'km';
}

export function saveLang(lang: Lang): void {
  write(K_LANG, lang);
}

function boolOrNull(v: unknown): boolean | null {
  return typeof v === 'boolean' ? v : null;
}

export function loadPrefs(): Prefs {
  const v = read(K_PREFS);
  if (typeof v !== 'object' || v === null) return DEFAULT_PREFS;
  const o = v as { user?: unknown; currency?: unknown };
  const u = (typeof o.user === 'object' && o.user !== null ? o.user : {}) as Record<string, unknown>;
  return {
    currency: o.currency === 'KHR' ? 'KHR' : 'USD',
    user: {
      paymentMethods: Array.isArray(u.paymentMethods)
        ? u.paymentMethods.filter((x): x is string => typeof x === 'string')
        : [],
      isNewCustomer: boolOrNull(u.isNewCustomer),
      hasMembership: boolOrNull(u.hasMembership),
    },
  };
}

export function savePrefs(p: Prefs): void {
  write(K_PREFS, p);
}
