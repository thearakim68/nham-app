#!/usr/bin/env node
// NHAM release smoke test. Dependency-free (Node 18+, global fetch).
// Usage: node tests/e2e/smoke.mjs [baseUrl]     (default http://localhost:4173)
// Works for root deployments (https://nham.pages.dev) and sub-path deployments
// (https://user.github.io/nham/) because every URL is resolved against the page URL.

const arg = process.argv[2] || 'http://localhost:4173';
const base = new URL(arg.endsWith('/') ? arg : arg + '/');
const failures = [];
let passed = 0;

function ok(msg) {
  passed++;
  console.log(`  ok    ${msg}`);
}
function fail(msg) {
  failures.push(msg);
  console.error(`  FAIL  ${msg}`);
}

async function get(url) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 20000);
  try {
    return await fetch(url, { redirect: 'follow', signal: ctrl.signal, headers: { 'user-agent': 'nham-smoke/1' } });
  } finally {
    clearTimeout(timer);
  }
}

function attr(tag, name) {
  const m = tag.match(new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i'));
  return m ? (m[1] ?? m[2] ?? m[3]) : null;
}

function isLocal(u) {
  return u.hostname === 'localhost' || u.hostname === '127.0.0.1' || u.hostname === '[::1]';
}

async function main() {
  console.log(`NHAM smoke test against ${base.href}`);

  // 1. Index page
  let html = '';
  try {
    const res = await get(base);
    const type = res.headers.get('content-type') || '';
    html = await res.text();
    if (res.status !== 200) fail(`/ returned HTTP ${res.status} (expected 200)`);
    else ok('/ returns 200');
    if (!/text\/html/i.test(type)) fail(`/ content-type is "${type}" (expected text/html)`);
    else ok('/ is text/html');
    if (!html.includes('NHAM')) fail(`/ HTML does not contain "NHAM"`);
    else ok('HTML contains "NHAM"');
    if (!/<div[^>]*\sid\s*=\s*["']?root["']?[\s>]/i.test(html)) fail('HTML has no <div id="root">');
    else ok('HTML has root div');
  } catch (e) {
    fail(`could not fetch ${base.href}: ${e.cause?.code || e.message}`);
    return;
  }

  if (base.protocol !== 'https:' && !isLocal(base)) fail(`base URL ${base.href} is not HTTPS`);

  // 2. Referenced assets
  const refs = new Map(); // absolute url -> kind
  const stripped = html.replace(/<!--[\s\S]*?-->/g, '');
  for (const tag of stripped.match(/<script\b[^>]*>/gi) || []) {
    const src = attr(tag, 'src');
    if (src) refs.set(new URL(src, base).href, 'script');
  }
  for (const tag of stripped.match(/<link\b[^>]*>/gi) || []) {
    const href = attr(tag, 'href');
    const rel = (attr(tag, 'rel') || '').toLowerCase();
    if (!href || href.startsWith('data:')) continue;
    if (/\b(stylesheet|manifest|icon|apple-touch-icon|modulepreload|preload)\b/.test(rel)) {
      refs.set(new URL(href, base).href, rel);
    }
  }
  if (![...refs.values()].includes('script')) fail('HTML references no <script src>');

  const bundles = [];
  for (const [url, kind] of refs) {
    const u = new URL(url);
    if (u.protocol !== 'https:' && !isLocal(u)) {
      fail(`${kind} referenced over insecure URL: ${url}`);
      continue;
    }
    try {
      const res = await get(url);
      if (res.status !== 200) {
        fail(`${kind} ${url} returned HTTP ${res.status}`);
        continue;
      }
      const type = res.headers.get('content-type') || '';
      const sameOrigin = u.origin === base.origin;
      // An SPA fallback serving index.html for a missing asset must not count as a pass.
      if (sameOrigin && kind !== 'manifest' && /text\/html/i.test(type)) {
        fail(`${kind} ${url} returned HTML (missing asset served by SPA fallback?)`);
        continue;
      }
      ok(`${kind} ${u.pathname} -> 200`);
      if (sameOrigin && (kind === 'script' || kind === 'modulepreload') && /\.m?js(\?|$)/.test(u.pathname + u.search)) {
        bundles.push({ url, text: await res.text() });
      } else {
        await res.arrayBuffer();
      }
    } catch (e) {
      fail(`${kind} ${url} could not be fetched: ${e.cause?.code || e.message}`);
    }
  }

  // 3. Manifest
  const manifestUrl = new URL('manifest.webmanifest', base);
  try {
    const res = await get(manifestUrl);
    if (res.status !== 200) {
      fail(`${manifestUrl.pathname} returned HTTP ${res.status}`);
    } else {
      const text = await res.text();
      let m;
      try {
        m = JSON.parse(text);
      } catch {
        fail(`${manifestUrl.pathname} is not valid JSON`);
      }
      if (m) {
        if (typeof m.name !== 'string' || !m.name.trim()) fail('manifest has no "name"');
        else ok(`manifest name "${m.name}"`);
        if (!Array.isArray(m.icons) || m.icons.length === 0) {
          fail('manifest has no "icons"');
        } else {
          ok(`manifest has ${m.icons.length} icon(s)`);
          for (const icon of m.icons) {
            if (!icon || typeof icon.src !== 'string') {
              fail('manifest icon without src');
              continue;
            }
            const iconUrl = new URL(icon.src, manifestUrl);
            try {
              const r = await get(iconUrl);
              const t = r.headers.get('content-type') || '';
              await r.arrayBuffer();
              if (r.status !== 200) fail(`manifest icon ${iconUrl.pathname} returned HTTP ${r.status}`);
              else if (/text\/html/i.test(t)) fail(`manifest icon ${iconUrl.pathname} returned HTML, not an image`);
              else ok(`manifest icon ${iconUrl.pathname} -> 200`);
            } catch (e) {
              fail(`manifest icon ${iconUrl.href} could not be fetched: ${e.cause?.code || e.message}`);
            }
          }
        }
      }
    }
  } catch (e) {
    fail(`manifest could not be fetched: ${e.cause?.code || e.message}`);
  }

  // 4. No insecure http:// links in the JS bundle (or the HTML itself)
  const allowed = (host) =>
    host === 'www.w3.org' || host === 'w3.org' || host === 'localhost' || host === '127.0.0.1' || host === '[::1]';
  const scan = (label, text) => {
    const bad = new Set();
    for (const m of text.matchAll(/http:\/\/([A-Za-z0-9.\-\[\]:]*)[^\s"'`<>)\\]*/g)) {
      const host = m[1].replace(/:\d+$/, '').toLowerCase();
      if (!host || !host.includes('.') && !allowed(host)) continue; // "http://" prefix checks, template fragments
      if (!allowed(host)) bad.add(m[0].slice(0, 120));
    }
    if (bad.size) fail(`${label} contains insecure http:// link(s): ${[...bad].slice(0, 8).join(', ')}`);
    else ok(`${label} has no insecure http:// links`);
  };
  if (bundles.length === 0) fail('no same-origin JS bundle was fetched, cannot scan for insecure links');
  for (const b of bundles) scan(new URL(b.url).pathname, b.text);
  scan('index.html', stripped);
}

try {
  await main();
} catch (e) {
  fail(`unexpected error: ${e.stack || e.message}`);
}

if (failures.length) {
  console.error(`\nSMOKE FAILED: ${failures.length} problem(s), ${passed} check(s) passed`);
  for (const f of failures) console.error(` - ${f}`);
  process.exit(1);
}
console.log(`\nSMOKE PASSED: ${passed} check(s) against ${base.href}`);
