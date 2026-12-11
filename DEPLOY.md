# NHAM deployment

Static site: `npm run build` produces `dist/`. No backend, no secrets, no paid services.
The build uses a relative base (`./`), so the same `dist/` works at a domain root or under a sub-path.

**Live URL:** https://thearakim68.github.io/nham/ (GitHub Pages, free plan).

## Pre-flight

Run from the project root:

```powershell
npm run typecheck
npm test
npm run build
npm run preview            # serves dist on http://localhost:4173, leave running
node tests/e2e/smoke.mjs   # second terminal; must print SMOKE PASSED
```

## GitHub Pages (current host)

The public repo `thearakim68/nham` holds only the built `dist/` on `main`; Pages serves that branch from `/`.
`dist/` keeps its own git checkout of that repo.

```powershell
npm run build
New-Item -ItemType File dist\.nojekyll -Force | Out-Null
cd dist
git add -A
git commit -m "Deploy NHAM static build"
git push origin main
cd ..
```

Note: `vite build` empties `dist/`, including its `.git` folder. Move `dist/.git` aside before building
and put it back afterwards, or re-clone the repo into `dist/` and copy the new build over it.

The first build after a push takes 1-3 minutes; HTTPS is automatic.
`public/_headers` is ignored by GitHub Pages, so no custom security headers apply there.

## Cloudflare Pages (alternative, free plan)

Needs an existing Cloudflare account. Do not upgrade the plan; direct upload is on the free plan.

With wrangler:

```powershell
npm run build
npx wrangler login
npx wrangler pages project create nham --production-branch main    # first time only
npx wrangler pages deploy dist --project-name nham --branch main
```

Without a CLI: in the Cloudflare dashboard go to Workers & Pages -> Create -> Pages -> "Upload assets",
name the project, and drag in the contents of `dist`.

`public/_headers` is applied automatically on Cloudflare (CSP, nosniff, frame deny, immutable `/assets/*`).

## Post-deploy verification

```powershell
node tests/e2e/smoke.mjs https://thearakim68.github.io/nham/
```

Must exit 0 with `SMOKE PASSED`. It checks: `/` is 200 HTML with "NHAM" and `#root`; every
script / stylesheet / manifest / icon referenced returns 200; `manifest.webmanifest` parses with
`name` and fetchable `icons`; no insecure `http://` links in the JS bundle; the base URL is HTTPS.

Then manually:
- Open the URL at phone width (360 / 390 / 430 px) and on desktop; check Khmer text wraps.
- Open one deal and one source entry and confirm the outbound link is https and opens the official source.

## Release record — 2026-12-11

### Test results
- `npx tsc --noEmit`: clean (strict).
- `npx vitest run`: 88/88 passed (74 domain: expiry boundaries, unknown caps/fees, minimum spend, card/new-customer/membership eligibility, KHR/USD integer precision, no conversion, filters/search incl. Khmer, ranking, safe links, validation; 14 data-integrity checks on `data/*.json`).
- `npm run build`: OK (JS 190 kB / 62 kB gzip).
- `node tests/e2e/smoke.mjs`: 15/15 against local preview and against the live URL.
- Headless Edge, real build at 390px: language toggle, basket ($5 -> "Save $1.00" ranked first; $2 -> below minimum), search (Latin + Khmer), detail sheet, copy-code button present only with a documented code, source + checkout links (https, allowlisted, noopener), favorites persisted, 8 source entries, empty state, memberships/chance-based in a separate section. No horizontal overflow.
- Screenshots reviewed at 360, 430 and 1280px. One defect found and fixed (oversized search box).

### Data
4 verified records, 2 unverified. Each verified source page was re-read directly (E-GetS Telegram posts 8976/8977/8979, PPCBank pandapro page) and amounts, dates and both codes confirmed. See `data/SOURCE_NOTES.md`.

### Limitations
- Coverage is small and E-GetS-heavy: foodpanda and ABA pages refused automated reads; Wing's pages returned no text, so its offer is listed as unverified with no amounts; Grab's membership page states no validity period, so it is unverified. WOWNOW had no current offers.
- Data is a static snapshot. Verified records turn "stale" in the UI 7 days after `checkedAt` and expire on their end date; nothing refreshes automatically.
- Savings cover the discount only. Delivery/service fees are unknown and never assumed zero; offers are never stacked.
- NHAM does not order, pay, or check live availability. Provider permission/affiliate approval has not been obtained; records are short factual summaries with source links.
- Khmer copy was machine-written and not reviewed by a native speaker.
- Not tested: clipboard write on a real device, PWA install prompt, Safari/iOS, a focus trap in the detail sheet.
- Browser checks used headless Edge rather than an interactive browser.
