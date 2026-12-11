# Source notes — checked 2026-12-11 (Asia/Phnom_Penh)

Method: one plain public page fetch per URL (two for Wing: /en/ and /km/), no logins, no private APIs, no retries against sites that refused. Pages were read through a text-extraction step, not by eye, so every fact below should be re-read by a human on the source page before release. Facts are summarized in our own words; no images or long text copied. Public visibility is not permission to republish or automate: all deals carry `permissionStatus: "public_summary"`.

## Fetch results

| Source | URL | Result |
|---|---|---|
| foodpanda deals | https://www.foodpanda.com.kh/en/contents/deals | HTTP 403. Nothing confirmed. Not retried. |
| Wing Surprise Box | https://www.wingbank.com.kh/en/promotion/get-up-to-5-off-at-foodpanda-from-surprise-box | Loaded but returned no readable text (/en/ and /km/). Nothing confirmed. |
| PPCBank free pandapro | https://www.ppcbank.com.kh/free-pandapro-with-ppcbank-visa/ | Loaded. Offer and end date confirmed. |
| ABA promotions | https://www.ababank.com/promotions/ | HTTP 403. Nothing confirmed. Not retried. |
| GrabUnlimited help | https://help.grab.com/passenger/en-kh/7587413229593 | Returned an "Oops! Something went wrong" error shell. Nothing confirmed. |
| E-GetS Telegram | https://t.me/s/e_gets and posts 8979, 8977, 8976, 8959 | Loaded. Fresh posts dated Dec 10-11. |
| WOWNOW Telegram | https://t.me/s/wownow_fooddelivery | Loaded. Newest visible posts (up to id 8616) cover offers ending in November 2026. |

Not fetched (out of scope for deals): foodpanda city page, affiliate, terms, Cloudflare limits, competitor directory.

## Deals and why each got its status

### ppcbank-visa-free-pandapro-6m — verified
- Confirmed on the PPCBank page: free pandapro on the 6-month plan; code VISA2PRO; payment must be by PPCBank Visa card; open to non-subscribers and renewing subscribers; "from now until 31 March 2027"; limited, first come first served; may be amended or ended without notice.
- Not confirmed: explicit start date (`startsAt` null; the article appears to be dated 24 Oct 2026), regular price, auto-renewal after 6 months, geography, remaining quota. `discountMinor` is null because no monetary value is stated.
- `endsAt` = 2027-03-31T23:59:59+07:00, treating "until 31 March 2027" as inclusive. That reading is ours; the page does not spell it out.
- `checkoutUrl` null: redemption is inside the foodpanda app and foodpanda.com.kh refused our fetch, so no link was confirmed.
- Type membership: must not be ranked as an immediate food saving.

### egets-little-caesars-save26 — verified
- Confirmed in post https://t.me/e_gets/8979 (posted Dec 11): $1 off orders of $3 or more with code SAVE26; Little Caesars solo meal set $4.99 in the app; offer period "09-20/12/2026".
- Not confirmed: whether SAVE26 is limited to Little Caesars or works platform-wide (we list the merchant because the code appears in that merchant's post), usage limit, branches, geography, delivery fees, new-customer restriction.
- Doubt: Telegram posts are images plus caption; the facts came from the caption text. Re-read the post before promoting the code.

### egets-hype-matcha-2-drinks — verified
- Confirmed in post https://t.me/e_gets/8977 (posted Dec 11): 2 drinks starting from $2.50; period "11-21/12/2026".
- Not confirmed: regular price (so no discount amount; type `other`, all money fields null), qualifying drinks, branches, limits.

### egets-sip-save-2-cups — verified
- Confirmed in post https://t.me/e_gets/8976 (posted Dec 11): 2 cups of coffee/drinks for $1.50; period "11-21/12/2026".
- Not confirmed: which stores take part (merchant null), regular price, branches, limits.

### wing-surprise-box-foodpanda — unverified
- The page body could not be read, so amount, dates, eligibility and terms are all null. SOURCES.md carries earlier research (9 Nov 2026 to 31 Jan 2027, up to $5, eligible new foodpanda users) but none of it was confirmed this session, so it is deliberately NOT in deals.json.
- `upTo: true` and `chanceBased: true` come only from the wording of the page address ("up to ... from surprise box"). `currency: "USD"` and `paymentMethods: ["wing"]` are placeholders implied by the campaign owner, not stated facts; no amount is attached.
- Remove this record rather than fill it in from memory. Promote to verified only after a human reads the page.

## Seen but not listed
- E-GetS "12.12 Mega Deals" (posts 8964, 8970, 8981; 11-13/12/2026): no amounts or codes; 8981 is a prize contest. Omitted.
- E-GetS Dola Flash Buy 12.12 (post 8959; 11-13/12/2026, Phnom Penh branch): unspecified discounts on products, not clearly food. Omitted.
- E-GetS posts mention a $2 red-envelope bonus for new E-GetS customers, with no terms or validity period. Not listed as a deal.
- WOWNOW: all visible offers ended by 30 Nov 2026 (codes WOW81 and BEN40 belong to expired posts). Nothing listed. The preview may not have shown the newest posts; check manually.
- foodpanda deals, ABA, GrabUnlimited: no content retrieved, so no deal records at all.

## Reuse and permission caveats
- No provider or bank has granted permission; these are short factual summaries with a link to the original. Ask before expanding coverage or using any branding or imagery.
- E-GetS `checkoutUrl` (https://sd.e-gets.com/t/h) is the app download link printed in E-GetS's own posts; it was not opened by us. If the app's link allowlist does not accept the `sd.e-gets.com` subdomain, set it to null.
- `verified` means "the source page stated this on 2026-12-11", not that the provider will honour it at checkout. Offers can be withdrawn early; the E-GetS drink offers end 21 Dec and SAVE26 ends 20 Dec, so recheck before those dates.

## Second pass — foodpanda and Grab (2026-12-11, late)

Goal: add verified foodpanda and Grab offers. Result: **no new verified records**.

- foodpanda.com.kh (home and deals page): HTTP 403 to automated reads. Not worked around.
- ababank.com Grab/Mastercard page: HTTP 403. Wing promotion pages: empty body.
- No official foodpanda Cambodia or Grab Cambodia Telegram channel could be identified.
- Canadia and ACLEDA promotion indexes were readable and list no current foodpanda or Grab offer.
- Added `grab-grabunlimited-membership` as **unverified**: Grab Cambodia's own page
  (https://www.grab.com/kh/en/blog/grabunlimited/, re-read directly by the lead) states the benefits,
  but it is dated March 2025 and gives no validity period or price.
- Deliberately NOT listed: Grab code NEWGRAB40 (official page is from September 2023, no validity
  period, very likely stale); foodpanda code FP2026 (seen only in a search snippet; page refused);
  ABA Mastercard KHR 4,000 Grab offer (page refused); several bank offers whose snippets show past end dates.
