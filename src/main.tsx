import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import Root from './ui/Root';
import { validateDeals } from './domain';
import type { SourceEntry } from './domain/types';
import rawDeals from '../data/deals.json';
import rawSources from '../data/sources.json';

// Static reviewed JSON only. Malformed records are dropped, never shown.
const deals = validateDeals(rawDeals as unknown);
const sources: SourceEntry[] = Array.isArray(rawSources)
  ? (rawSources as unknown[]).filter(
      (s): s is SourceEntry =>
        !!s &&
        typeof s === 'object' &&
        typeof (s as SourceEntry).id === 'string' &&
        typeof (s as SourceEntry).url === 'string' &&
        typeof (s as SourceEntry).nameEn === 'string',
    )
  : [];

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Root deals={deals} sources={sources} />
  </StrictMode>,
);

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}
