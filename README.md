# Aura GlowUp — Web2App funnel

Web funnel for the Aura GlowUp Flutter app. Spec: [WEB2APP_REACT_GUIDELINE.md](WEB2APP_REACT_GUIDELINE.md).

Scope (product decision, narrower than the guideline's full parity matrix):

1. **Onboarding** (`/start/*`): landing → quiz → "building your plan" → plan → why us → photo tips.
2. **Face Harmony** (mandatory, last onboarding step, free): no skip; the funnel continues only with a result.
3. **Procedure catalog**: Face Harmony picks preselected (else the quiz category), starting from the same selfie.
4. **Hard paywall** before the preview: no close button / Escape (browser Back still leaves). Decision
   `previewRequiresPro` in `pending-decisions.ts`; the BFF refuses `procedures.start` / `aesthetic.start` with
   `402 PRO_REQUIRED` unless the server entitlement is Pro, so the paywall cannot be bypassed.
5. After checkout the success page links back to the preview; the result screen points to the app.

Glow Guide, habits, history, profile, settings and Spiritual Deep Dive are app-only. `/app/*` redirects to `/start`
until the funnel is finished (`aura_ob_done` cookie, flow routing only).

## Scripts

| Command | What it does |
|---|---|
| `npm run dev` / `build` / `start` | Next.js 15 |
| `npm run lint` / `typecheck` / `test` | ESLint, `tsc --noEmit`, Vitest |
| `npm run l10n:export` | Re-export `messages/{en,tr}.json` from `../auraglowup/lib/core/l10n/strings.dart` (read-only) |
| `npm run assets:optimize` | Re-build `public/assets` (WebP) from `../auraglowup/assets` (read-only) |

Node ≥ 20.19. Copy `.env.example` to `.env.local` to override the upstream.

## Architecture rules

- **Browser → BFF only.** The client calls `/api/proxy/*`; `src/app/api/proxy/[...path]/route.ts` forwards only the allow-listed routes in `src/lib/server/bff-routes.ts`.
- **deviceId** lives in the httpOnly `aura_did` cookie (set by middleware or the BFF). Client-sent `deviceId` is ignored.
- **Entitlement** is decided only in `src/lib/entitlement/server.ts` and fails closed. The BFF strips any client premium flag and injects the server value. `test/is-premium-guard.test.ts` fails if `isPremium` appears anywhere else (the API schemas rename catalog flags to `requiresPro`).
- **Open questions** (guideline §19) live in `src/config/pending-decisions.ts`. Nothing else may hardcode them.
- Rate limiting is in-memory per instance; production needs a shared store.

## Routes

| Route | Notes |
|---|---|
| `/start` | SSR ad landing (welcome step). Open to everyone. |
| `/welcome/disclaimer` | Medical disclaimer + 18+ gate → httpOnly `aura_gate` cookie. Under 18 → `aura_blocked` → `/blocked`. |
| `/start/{age,skin-tone,skin-type,category,procedures,goal,plan-summary,social-proof,permissions,face-harmony}` | 11-step onboarding (`src/features/onboarding/steps.ts`), nothing skippable. Gated by middleware; deep links can't skip required answers. |
| `/paywall?source=` | Standalone (soft) paywall. Checkout via `/api/billing/checkout` (503 until billing is decided). |
| `/checkout/success` | Polls the server entitlement after checkout, then pushes account creation. |
| `/login`, `/account`, `/get-the-app` | Auth adapter returns 503 until the provider is decided. `/account` also has *Delete my results* and *Start over*. |
| `/app` | Studio: credits + the three web features + "get the app". Funnel header (logo, *Get the app*) and footer (legal, cookie preferences, account); no tab bar. |
| `/app/face-harmony` | Free analysis (AI consent) → results, select all, sticky "Create simulation"; mixed picks open a category sheet. |
| `/app/procedures/{surgical,non-surgical}?preselect=` | Catalog (`n/max`, max from `pending-decisions.ts`), intensity, photo, ownership (resets per photo), credit pre-flight. |
| `/app/procedures/result/[id]` | Blur-to-reveal, before/after slider, mandatory disclaimer, save/share with a fresh signed URL, then the app CTA. |

### Job engine (`src/lib/jobs`, `src/features/generation`)

POST with a `requestId` (reused only when retrying the same attempt after a transient failure) → poll every 3 s, max 40,
waking up immediately on `visibilitychange`. After a 202 the job is saved to `sessionStorage` (`aura_active_job_v1`) and
resumed after a reload. A `localStorage` lock with a 20 s TTL plus `BroadcastChannel` allows one generation at a time
across tabs. `PRO_REQUIRED` / `CREDIT_REQUIRED` and the pre-flight (not Pro, while previews need Pro) open the hard paywall.

### Privacy, experiments and hardening

- **Cookie consent** (`src/lib/consent`, `src/components/consent`): first-party `aura_consent` cookie (v1, 180 days). Analytics sinks declare
  `requires: 'analytics' | 'marketing'` and stay off until the user opts in. Preferences reopen from the footer.
- **Analytics contract** (`src/lib/analytics/contract.ts`): required props per event; dev builds warn on missing or forbidden props and
  `test/analytics-contract.test.ts` scans every `track()` call.
- **Experiments** (`src/config/experiments.ts`): middleware buckets each device deterministically (FNV-1a of deviceId + experiment id) and
  stores the variant in `aura_exp_<id>`. Read it with `useExperiment()`. QA override `?exp_<id>=<variant>` works outside production or with
  `EXPERIMENT_OVERRIDES=1`.
- **Security headers** (`src/config/security-headers.mjs`): CSP, HSTS, frame-ancestors none, camera limited to self. Extra image/API hosts go
  in `NEXT_PUBLIC_MEDIA_ORIGINS`; ad pixel hosts must be added when a sink is wired.
- **In-app browsers**: camera errors inside Instagram/TikTok/etc. offer "Open in browser" / "Copy link" (`src/components/ui/open-in-browser.tsx`).
- **Delete my results**: `/account` removes every procedure and look result through the API (`src/lib/delete-results.ts`).

Release status: [RELEASE_CHECKLIST.md](RELEASE_CHECKLIST.md). CI: `.github/workflows/ci.yml`.
