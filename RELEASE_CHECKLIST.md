# Release checklist (guideline §18 + Phase 4)

Web scope: the funnel plus Face Harmony and procedure previews. Everything else is app-only.

Legend: ✅ automated (CI fails if it regresses) · 🟢 verified by hand in a production build · ⬜ manual, still to do on real devices ·
⛔ blocked by an open decision in `src/config/pending-decisions.ts`

Run before every release: `npm run lint && npm run typecheck && npm test && npm run build` (same as `.github/workflows/ci.yml`).

## §18 QA checklist

| Item | Status | Evidence / what is left |
|---|---|---|
| iOS Safari 17+, Chrome Android, Instagram / TikTok in-app browsers, desktop browsers | ⬜ | Detection + "Open in browser / Copy link" are ✅ (`src/lib/image/image.test.ts`). Needs a real-device pass, especially camera inside Instagram/TikTok on iOS. |
| Camera: allow, deny, no camera, front/back, mirrored capture, EXIF, HEIC, > 15 MB | ✅ / ⬜ | Resize, 15 MB guard, HEIC detection, in-app/insecure blocking are tested. Allow/deny/switch/mirroring need a real-device pass. |
| Every §6.8 error code shows the right message | ✅ | `src/lib/api/errors.test.ts` (key existence, no age wording, CREDIT_REQUIRED → paywall). Mapped by unit tests, not MSW. |
| Refresh mid-generation resumes; two tabs can't start two jobs | ✅ 🟢 | `src/lib/jobs/jobs.test.ts` (resume budget, cross-tab lock, broadcast). |
| Results load after signed URLs expire | ✅ 🟢 | Save/share fetch a fresh URL. History is app-only now. A 60-min soak on a device is still worth doing. |
| Mixed-category Face Harmony picks show the category picker | ✅ | `src/features/face-harmony/selection.test.ts` |
| Paywall can always be closed · restore/login · entitlement < 10 s after checkout | ⚠️ changed / ⛔ | Product decision `previewRequiresPro`: the preview paywall is **hard** (no close/Escape; browser Back leaves it). Other paywalls stay closable. Server-side: `402 PRO_REQUIRED` (`src/lib/server/bff.test.ts`). Checkout success polls every 1 s (15 s cap) and links back to the preview. Restore/login and the real < 10 s check are ⛔ `authProvider`, `billingProvider`. Legal must review the hard paywall copy (see below). |
| Unentitled user faking `isPremium` is refused | ✅ | `test/is-premium-guard.test.ts`, `src/lib/server/bff.test.ts`, `src/lib/entitlement/server.test.ts` (fails closed). Backend-side refusal must also be confirmed against the real API. |
| Start over (reset) · delete results · delete account removes server data | ✅ / ⛔ | `/account`: `src/lib/app-data.test.ts`, `src/lib/delete-results.test.ts`. Account deletion ⛔ `authProvider`. |
| en/tr key parity | ✅ | `test/web-messages.test.ts` (parity, ICU validity, every used key exists) |
| Lighthouse ≥ 90 perf + a11y on landing and `/start` | ⬜ | Not measured: no Chrome on the build machine. Unthrottled local LCP ≈ 0.3 s, landing has no hero image (LCP = SSR text), First Load JS 103 kB shared. Run Lighthouse (mobile, 4G) on the deployed preview. |
| Streak / Aura score / consistency unit tests | n/a | Habits are app-only (web scope is the funnel). |

## Phase 4 items

| Item | Status | Notes |
|---|---|---|
| Accessibility (WCAG 2.2 AA) | 🟢 | Scripted audit of 14 pages (names, alt, labels, headings, duplicate ids): 0 issues. Sheets trap focus + Escape. Pink `#FF788D` used only for fills/icons/large display. Screen-reader pass (VoiceOver/TalkBack) still ⬜. |
| Performance | 🟢 / ⬜ | `qrcode` lazy-loaded; images via `next/image` WebP; see Lighthouse row above. |
| In-app browser QA | ✅ / ⬜ | Detection for Instagram, Facebook, TikTok, Snapchat, LINE, Android WebView; Android `intent://` + iOS `x-safari-https://` escape. Note: leaving the in-app browser loses device storage (quiz answers, onboarding selfie) because storage is per browser. |
| Cookie consent (§14.6) | ✅ 🟢 | `aura_consent` cookie, reject as prominent as accept, analytics/marketing sinks off until consent (`src/lib/analytics/analytics.test.ts`). Preferences reachable from the funnel footer. |
| Analytics QA (§15) | ✅ | `EVENT_CONTRACT` + static scan of every `track()` call (`test/analytics-contract.test.ts`); dev warns on missing/forbidden props. `account_created` not fired yet (⛔ `authProvider`). No sink is wired yet. |
| A/B paywall infra | ✅ | `src/config/experiments.ts`, deterministic FNV-1a bucket per device, `aura_exp_*` cookie, variant on `paywall_viewed` / `checkout_started` / `purchase_success` and in checkout attribution. QA override `?exp_paywall_v1=<variant>` off in production unless `EXPERIMENT_OVERRIDES=1`. |
| Security headers | ✅ | CSP, HSTS (prod), frame-ancestors none, Permissions-Policy camera=self (`test/security-headers.test.ts`). CSP still allows inline scripts (nonce-based CSP is a follow-up). Add pixel hosts to the CSP when sinks are wired. |
| Delete all my results (§14.5) | ✅ | `/account` → "Delete my results". |

## Legal review (⛔ `legalSignOff`) — hand to legal

- [ ] Hard paywall in front of the procedure preview (no close button): acceptable for our markets? Face Harmony stays free.
- [ ] Paywall copy: price, renewal period, trial terms, cancellation path visible before checkout (FTC click-to-cancel, EU 14-day withdrawal + waiver for digital content, Turkish distance-sales regulation).
- [ ] Privacy policy names the AI processors (backend → fal.ai / model providers → Supabase storage), the payment provider, and the cookie categories used by the banner.
- [ ] Attribution (`utm_*`, click ids, referrer) is stored first-party before consent and only sent with checkout; confirm this is acceptable under GDPR/KVKK or gate it behind consent.
- [ ] Medical disclaimer + procedure-result disclaimer text (EN/TR).
- [ ] Ads policy (§14.8) flagged to marketing: landing claims must match the ads; no before/after creatives where restricted.

## Blocked by open decisions

See `pendingDecisions()` in `src/config/pending-decisions.ts`: max procedures, auth provider, billing provider, web pricing, free-credit scope,
habits sync, public share page, legal sign-off, support email, Play Store package, staging API.
