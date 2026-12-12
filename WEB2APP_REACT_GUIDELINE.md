# Aura GlowUp: Web2App Build Guideline for the React Web Team

**Audience:** Senior React / Next.js engineer building the web version of Aura GlowUp
**Source of truth:** Flutter app `auraglowup` v2.4.0+11 (92 Dart files, ~27.7k LOC), reviewed 2026-12-04
**Backend:** The same backend the mobile app uses today: `https://fal-proxy-nine.vercel.app` (Next.js on Vercel, fal.ai for generation, Supabase storage)

---

## 0. TL;DR

1. **Goal.** Ship a web app with the same features as the mobile app, on the same backend, set up as a Web2App funnel: paid ads, then web onboarding, then the "aha" moment (Face Harmony), then a web paywall (Stripe, no 15–30% store fee), then account creation, then the app download.
2. **The backend contract is small and well defined.** There are 4 API areas: Aesthetic (makeup styles), Procedures (surgical and non-surgical previews), Face Harmony (analysis), and Credits. They are all JSON, all identify users by an anonymous `deviceId`, and generation runs as async jobs you poll. Section 6 has the full contract in TypeScript.
3. **Fix this before launch.** The mobile app sends `isPremium: true/false` from the client, and the server trusts it. On the web anyone can flip that in DevTools and get unlimited paid generations. Before the web paywall goes live, entitlement **must** be decided on the server (Section 5).
4. **Accounts are required for Web2App.** Today identity is a random UUID per device. Someone who buys on the web must get Pro in the iOS or Android app, so we need a user account and a cross-platform entitlement. The recommendation is RevenueCat (it already supports App Store, Play and Stripe/Web Billing) plus email magic link or Apple/Google sign-in.
5. **Everything except AI generation is local today.** Habits, onboarding profile and settings live in `SharedPreferences`. Keep the same JSON schemas in `localStorage`/IndexedDB on the web for v1, and plan a server sync for v2.
6. **Do not copy known mobile bugs.** Section 13 lists them: a max-procedure mismatch, a dead gallery, wrong doc paths, hardcoded style data, and more.

---

## 1. Product overview

Aura GlowUp is an AI "glow-up" app for women aged 18+. It has five pillars:

| Pillar | What the user does | Backend? | Monetization |
|---|---|---|---|
| **Face Harmony** | Uploads a selfie and gets an AI facial-proportion analysis: 7 dimensions with scores, plus recommended and not-recommended procedures | `POST /api/v1/face-harmony` (sync) | **Free**, uses no credits. This is the aha and lead magnet |
| **Procedure Preview** | Picks surgical or non-surgical procedures, an intensity and a selfie, and gets an AI before/after image | `/api/v1/procedures/*` (async job) | Uses credits. Pro = unlimited |
| **Glow Guide (makeup looks)** | Picks one of 9 aesthetic styles plus a selfie and gets an AI makeup transformation | `/api/v1/aesthetic/*` (async job) | Uses credits. Pro = unlimited |
| **Habits** | Daily glow-up routines (skin, fitness, wellness, sleep…), streaks, an Aura score, guided workout timer | **Local only** | Free |
| **Spiritual Deep Dive** | Static rituals and affirmation content | None | **Pro only** |

Free users get **1 credit** by default (server-side, see `GET /api/v1/credits`). Pro is a subscription.

Languages: **English (default) and Turkish.** Light theme only.

---

## 2. Feature parity matrix (mobile to web)

| # | Mobile screen / file | Web route (suggested) | Priority | Notes |
|---|---|---|---|---|
| 1 | `SplashScreen` (animated kiss stamp + sound) | none, or a 600 ms CSS intro on `/` | P2 | Don't autoplay sound on the web, because browsers block it |
| 2 | `MedicalDisclaimerScreen` (disclaimer + 18+ gate) | `/welcome/disclaimer` (modal gate) | **P0** | Under 18: mobile calls `SystemNavigator.pop()`. On the web, show a hard block page and remember it |
| 3 | `GlowOnboardingShell` (13 steps) | `/start/[step]` | **P0** | This is the Web2App funnel. Each step gets its own URL for analytics and ad landing |
| 4 | `S10bFaceHarmonyScreen` (onboarding aha) | `/start/face-harmony` | **P0** | Free analysis is the conversion hook |
| 5 | `S12PaywallScreen` / `PaywallScreen` | `/start/paywall` and `/paywall` | **P0** | Stripe/RevenueCat Web Billing instead of IAP |
| 6 | `AppShell` (4 tabs) | `/app` layout: bottom nav on mobile, sidebar on desktop | P0 | Tabs: Glow Up, History, Habits, Profile |
| 7 | `TodayTab` (card carousel) | `/app` (Glow Up home) | P0 | 5 cards, see Section 8.3 |
| 8 | `FaceHarmonyScreen` | `/app/face-harmony` | P0 | |
| 9 | `ProcedureCatalogScreen` | `/app/procedures/[surgical\|non-surgical]?preselect=a,b` | P0 | |
| 10 | `ProcedureResultScreen` | `/app/procedures/result/[previewId]` | P0 | Before/after slider + **mandatory disclaimer** |
| 11 | `GlowGuideScreen`, `SelfieGuideScreen`, `StandaloneSelfieScreen` | `/app/glow-guide`, `/app/glow-guide/[styleId]` | P0 | |
| 12 | `AestheticResultScreen` | `/app/glow-guide/result/[jobId]` | P0 | |
| 13 | `GeneratingOverlay` / `FaceHarmonyAnalyzingOverlay` | Shared `<GeneratingOverlay>` component | P0 | Brand moment: keep the animated rings and shimmer bar |
| 14 | `HistoryTab` (Procedures / Glow Guide tabs) | `/app/history?tab=procedures\|looks` | P1 | |
| 15 | `HabitsTab` + sheets + `WorkoutPlayerScreen` | `/app/habits`, `/app/habits/workout/[guideId]` | P1 | Big screen (2k LOC). Use the Wake Lock API for the timer |
| 16 | `ProfileTab`, `EditProfileScreen`, `FullscreenViewerScreen` | `/app/profile`, `/app/profile/edit` | P1 | See Section 13: the gallery is never populated |
| 17 | `SettingsScreen` | `/app/settings` | P1 | "Manage subscription" goes to the Stripe Customer Portal |
| 18 | `SpiritualScreen` | `/app/spiritual` (Pro gate) | P2 | Static content |
| 19 | `SelfieCameraScreen` (custom mirrored camera) | `<SelfieCamera>` with `getUserMedia` | P0 | Section 9 |
| 20 | **New for web** | `/login`, `/account`, `/get-the-app` | **P0** | Required for Web2App (Section 5) |

---

## 3. How the mobile app is built (so you can map it)

```
lib/
├── main.dart                 # Bootstraps repos/services, Riverpod ProviderScope overrides
├── providers/app_providers.dart  # settings, subscription, credits, faceHarmony, shellIndex
├── core/
│   ├── l10n/strings.dart     # ~960 keys, {en, tr} map. S.t(context,'key') / S.tl(lang,'key')
│   ├── theme/                # app_theme.dart + glow_tokens.dart (design tokens, Section 11)
│   ├── widgets/              # Shared glow components, photo widgets, feedback widgets
│   ├── analytics/            # AnalyticsService interface (console impl only, no real analytics yet)
│   └── utils/                # Selfie camera, face photo picker
├── data/
│   ├── models/               # aesthetic, procedure, face_harmony, habit models
│   ├── services/             # HTTP clients: aesthetic, procedure, face_harmony, credit, subscription(IAP), device_id
│   └── repositories/         # SharedPreferences persistence: settings, onboarding, habits, transformations
└── features/                 # glow_onboarding, today, procedure, history, habits, profile, paywall, settings, legal, shell
```

| Flutter concept | Web equivalent |
|---|---|
| Riverpod `ChangeNotifierProvider` / `StateNotifierProvider` | Zustand stores (client state) + TanStack Query (server state) |
| `SharedPreferences` | `localStorage` via Zustand `persist`. Use IndexedDB (`idb-keyval`) for image blobs |
| `flutter_secure_storage` (deviceId) | httpOnly cookie set by your BFF + `localStorage` mirror |
| `Navigator.push` | Next.js App Router routes. Use intercepting routes for sheets and modals |
| `showModalBottomSheet` | Vaul drawer on mobile widths, Radix Dialog on desktop |
| `image_picker` / `camera` | `<input type="file" accept="image/*">` + `getUserMedia` |
| `gal` (save to gallery) | `<a download>` / `navigator.share({ files })` |
| `share_plus` | Web Share API with a copy-link fallback |
| `in_app_purchase` | Stripe Checkout or RevenueCat Web Billing |
| `wakelock_plus` | `navigator.wakeLock.request('screen')` |
| `audioplayers` | `HTMLAudioElement`, only after a user gesture |
| `permission_handler` | Browser permission prompts (camera only; notifications optional) |

---

## 4. Recommended web stack

| Concern | Choice | Why |
|---|---|---|
| Framework | **Next.js 15 (App Router) + TypeScript (strict)** | SSR/SSG for ad landing pages (speed means lower CPA), route handlers act as a BFF, same Vercel platform as the backend |
| Styling | Tailwind CSS v4 with tokens from Section 11 as CSS variables | Fast, and the mobile app is already token-driven |
| UI primitives | Radix UI / shadcn, Vaul (drawers), Framer Motion | Sheets, dialogs, onboarding transitions |
| Server state | TanStack Query v5 | Polling (`refetchInterval`), cache, retries |
| Client state | Zustand + `persist` | Mirrors the Riverpod notifiers 1:1 |
| Forms / validation | Zod (+ react-hook-form for account and settings) | Validate API responses at runtime too |
| i18n | `next-intl` | en/tr with locale-prefixed routes (`/tr/start`) for SEO and ads |
| Payments | **RevenueCat Web Billing** (preferred) or Stripe Checkout + Customer Portal | Entitlements that work across platforms (Section 5) |
| Auth | Supabase Auth (already in the stack for storage), or Clerk | Magic link + Apple + Google |
| Analytics | PostHog (product) + GA4 + Meta Pixel/CAPI + TikTok Pixel/Events API | Web2App lives on attribution |
| Error monitoring | Sentry | |
| Image processing | Canvas / `createImageBitmap`; `heic2any` lazy-loaded fallback | Section 9 |
| Testing | Vitest + Testing Library, Playwright (incl. mobile Safari emulation), MSW for API mocks | |

**Mobile-first.** Most Web2App traffic comes from Instagram and TikTok in-app browsers. Design for a 390×844 viewport first and test inside those in-app WebViews (they have camera and payment quirks).

---

## 5. Identity, entitlement and the Web2App model (decide this first)

### 5.1 How it works today (mobile)

- `DeviceIdService.getOrCreate()` creates a UUID v4 and stores it in secure storage and prefs. Every API call sends `deviceId`. **There are no accounts.**
- `SubscriptionService` buys through StoreKit or Play Billing. On `purchased`/`restored` it calls `settings.setPremium(true)`, **only on the device**.
- Then `AestheticService`, `ProcedureService` and `CreditService` send `isPremium: settings.isPremium` to the server. **The server takes the client's word for it.** There is no receipt validation.

> ⚠️ **Critical security issue.** On the web, `isPremium` sits in plain JS and the request body is visible in DevTools. Anyone can send `isPremium: true` and generate unlimited images, and every image costs real fal.ai money. (The same exploit already works against the mobile API with a proxy tool. The web just makes it trivial.)

### 5.2 Target architecture

```
                ┌──────────────┐  purchase   ┌───────────────┐
  iOS app ──────┤ App Store    ├────────────▶│               │
  Android app ──┤ Play Billing ├────────────▶│  RevenueCat   │──webhook──┐
  Web app  ─────┤ Stripe/RC Web├────────────▶│ (entitlement  │           │
                └──────────────┘             │   "pro")      │           ▼
                                             └───────────────┘   ┌──────────────────┐
   all clients ──(auth token / deviceId)────────────────────────▶│ fal-proxy backend │
                                                                 │ users, devices,   │
                                                                 │ entitlements,     │
                                                                 │ credits ledger    │
                                                                 └──────────────────┘
```

**Backend changes needed (coordinate with the backend owner):**

1. A `users` table, plus `user_devices(user_id, device_id)` so existing anonymous mobile history moves to the account when the user signs in.
2. An `entitlements` table fed by RevenueCat webhooks (or Stripe webhooks for `checkout.session.completed`, `customer.subscription.updated/deleted`).
3. **Ignore `isPremium` from the client.** Work out premium on the server from the userId/deviceId. Keep accepting the field for older mobile builds, but don't trust it.
4. Accept `Authorization: Bearer <jwt>` on all endpoints. Fall back to `deviceId` for anonymous users.
5. A credit ledger that is enforced on the server. `CREDIT_REQUIRED` already exists as an error code, so keep it.
6. CORS: if the browser calls the backend directly, allow-list the web origin. **Recommended instead: call through your own Next.js route handlers (BFF).** That avoids CORS, hides the upstream, lets you attach auth, and lets you rate-limit.

### 5.3 The Web2App user journey

```
Ad (Meta/TikTok) ──▶ /start  (landing, SSR, <1.5s LCP)
   └▶ Disclaimer + 18+ gate
   └▶ Quiz: age → skin tone → skin type → category → procedures → goal
   └▶ Plan summary  (personalised "your plan" — builds commitment)
   └▶ Aha preview    (demo reel)
   └▶ Face Harmony   (FREE real AI analysis on their selfie — the hook)
   └▶ Social proof
   └▶ Paywall (web pricing; trial/intro offer; Stripe)
         ├─ paid ──▶ create account (email/Apple/Google) ──▶ /get-the-app
         │               (deep link + QR on desktop; "log in with same email")
         │               └▶ also: continue on web ──▶ /app
         └─ skip ───▶ /app (free tier, 1 credit) — paywall re-shown on credit exhaustion
```

Principles:

- **Anonymous first.** Don't ask for an account before the paywall. Create the `deviceId` on the first visit (cookie + localStorage) so Face Harmony works with no friction.
- **Account at or after purchase.** Prefill the email from Stripe Checkout.
- **Make the app download obvious after purchase.** Show an App Store / Play badge with a smart link that carries a one-time login token or tells the user to sign in with the same email. On desktop, show a QR code.
- **The web app is also a real product** for people who never install the app. It must have full parity.
- Keep onboarding answers + UTM + `fbclid`/`ttclid` + `_fbp` in the profile so you can send server-side conversion events (Meta CAPI and TikTok Events API) on purchase.
- Pricing: on the web you keep ~97% minus Stripe fees instead of 70–85%. Use some of the margin for a better intro offer, and A/B test weekly vs monthly vs yearly, matching Android's base plans (Section 10).
- Store policy: rules about linking from the native apps to web purchases differ by storefront and change often. Check the current App Store and Play policies before you add any "buy on web" link **inside the native apps**. The web funnel itself is not affected.

---

## 6. API contract (same backend)

**Base URL:** `https://fal-proxy-nine.vercel.app`
**Path prefix:** **`/api/v1/...`**. The older docs in the repo (`flutter-aesthetic-integration.md`, `flutter-procedure-integration.md`) say `/v1/...`, but the shipping code uses `/api/v1/...`, so trust the code.
**Images:** raw base64 **without** the `data:image/jpeg;base64,` prefix. Max 1536 px on the longest edge, JPEG quality 0.85.
**Content-Type:** `application/json`

### 6.1 Shared TypeScript types

```ts
// lib/api/types.ts
export type Locale = 'en' | 'tr';
export type JobStatus = 'queued' | 'validating' | 'processing' | 'succeeded' | 'failed' | 'blocked';
export const TERMINAL: JobStatus[] = ['succeeded', 'failed', 'blocked'];

export interface ApiErrorBody { error?: string; code?: string }
export class ApiError extends Error {
  constructor(public status: number, public code: string | undefined, message: string) { super(message); }
}

export type ErrorCode =
  // selfie validation (422)
  | 'NO_FACE' | 'MULTIPLE_FACES' | 'FACE_NOT_VISIBLE' | 'TOO_BLURRY' | 'POOR_LIGHTING'
  | 'OBSTRUCTED' | 'HEAVY_FILTER' | 'INAPPROPRIATE_CONTENT' | 'MINOR_DETECTED'
  // procedure request (400/403)
  | 'OWNERSHIP_REQUIRED' | 'TOO_MANY_PROCEDURES' | 'MIXED_CATEGORIES' | 'AGE_RESTRICTED' | 'PUBLIC_FIGURE'
  // throttling / billing / transient
  | 'CONCURRENT_LIMIT' | 'CREDIT_REQUIRED' | 'MODERATION_FETCH_ERROR' | 'OUTPUT_MODERATION' | 'MODEL_BUSY';
```

### 6.2 Aesthetic (Glow Guide makeup looks)

| Method | Path | Body / Query | Success |
|---|---|---|---|
| GET | `/api/v1/aesthetic/styles` | – (supports `ETag`/`If-None-Match` → 304) | `{ styles: AestheticStyle[] }` |
| POST | `/api/v1/aesthetic/generations` | `{ deviceId, requestId, isPremium, styleId, imageBase64, imageMime:'image/jpeg', intensity? }` | `202 {jobId,status:'queued',estimatedSeconds:30}` or `200 {jobId,status:'succeeded',cached:true}` |
| GET | `/api/v1/aesthetic/generations/:jobId?deviceId=` | – | `AestheticJob` |
| GET | `/api/v1/aesthetic/generations?deviceId=&styleId=&limit=&offset=` | – | `{ jobs: AestheticJob[], total, limit, offset }` |
| DELETE | `/api/v1/aesthetic/generations/:jobId?deviceId=` | – | `{ ok: true }` (deletes the DB row and the stored images) |
| PATCH | `/api/v1/aesthetic/generations/:jobId/favorite` | `{ deviceId, isFavorite }` | `{ ok: true, isFavorite }` |

```ts
export interface AestheticStyle { id: string; displayName: string; shortDescription: string; previewAsset: string; isPremium: boolean }
export type AestheticIntensity = 'subtle' | 'balanced' | 'bold';
export interface AestheticJob {
  jobId: string; status: JobStatus; styleId: string; intensity: AestheticIntensity | null;
  resultUrl: string | null; originalUrl: string | null; errorCode: string | null;
  isFavorite: boolean; createdAt: string; completedAt: string | null;
}
```

**Style IDs used by the app** (they are hardcoded in `glow_guide_screen.dart`, along with local preview images):

| styleId | Label key | Preview asset |
|---|---|---|
| `soft_girls` | ggStyle1Title | `glow_looks/softgirl_look.jpg` |
| `latina_baddie` | ggStyle2Title | `glow_looks/latina_look.jpg` |
| `kpop` | ggStyle3Title | `glow_looks/kpop_look_2.jpg` |
| `dark_feminine` | ggStyle4Title | `glow_looks/dark_feminine_look.jpg` |
| `abg` | ggStyle5Title | `glow_looks/abg_look.jpg` |
| `toasty` | ggStyle6Title | `glow_looks/toasty_look.jpg` |
| `douyin` | ggStyle7Title | `glow_looks/douyin_look.jpg` |
| `egirl` | ggStyle8Title | `glow_looks/egirl_look.jpg` |
| `clean_girl` | ggStyle9Title | `glow_looks/cleangirl_look.jpg` |

> Recommendation: load the list from `GET /styles` and use the local images only as a fallback keyed by `id`. That way you can add a style without shipping a web release.

### 6.3 Procedures (surgical and non-surgical preview)

| Method | Path | Body / Query | Success |
|---|---|---|---|
| GET | `/api/v1/procedures/catalog?category=surgical\|non_surgical` | (ETag supported) | `{ procedures: ProcedureItem[] }` |
| POST | `/api/v1/procedures/previews` | `{ deviceId, requestId, isPremium, procedureIds[], imageBase64, imageMime, intensity, ownershipConfirmed: true }` | `202 {previewId,status:'queued',estimatedSeconds:45,disclaimer}` or `200 {previewId,status:'succeeded',cached:true,disclaimer}` |
| GET | `/api/v1/procedures/previews/:previewId?deviceId=` | – | `ProcedurePreview` |
| GET | `/api/v1/procedures/previews?deviceId=&category=&limit=&offset=` | – | `{ previews: ProcedurePreview[], total, limit, offset }` |
| DELETE | `/api/v1/procedures/previews/:previewId?deviceId=` | – | `{ ok: true }` |

```ts
export type ProcedureCategory = 'surgical' | 'non_surgical';
export type ProcedureIntensity = 'subtle' | 'natural' | 'defined'; // default 'natural' (middle position)
export interface ProcedureItem {
  id: string; category: ProcedureCategory; displayName: string; shortDescription: string;
  targetRegion: string; intensityLevels: ProcedureIntensity[]; isPremium: boolean;
}
export interface ProcedurePreview {
  previewId: string; status: Exclude<JobStatus, 'validating'>; procedureIds: string[];
  category: ProcedureCategory | ''; intensity: ProcedureIntensity;
  resultUrl: string | null; originalUrl: string | null; errorCode: string | null;
  disclaimer?: { key: 'disclaimer.procedurePreview'; required: boolean };
  createdAt: string; completedAt: string | null;
}
```

**Catalog IDs (18):**
- surgical: `rhinoplasty, facelift, blepharoplasty, genioplasty, buccal_fat_removal, otoplasty, neck_lift, brow_lift, lip_lift`
- non_surgical: `botox_upper_face, botox_masseter, lip_filler, cheek_filler, tear_trough_filler, chin_filler, laser_resurfacing, pigment_laser, skin_booster`

**Contract rules (the backend enforces them, and the UI must as well):**
1. `ownershipConfirmed: true` is required. The UI needs an explicit checkbox, and it **resets every time a new photo is picked**.
2. All selected procedures must be in **one category**. The catalog screen is already scoped to one category.
3. **Max procedures:** the backend docs say **3**, but the mobile UI allows **6**. ⚠️ Ask the backend team which is correct before building (Section 13). Put the limit in a single constant.
4. When `disclaimer.required === true`, the result image **must not show until the disclaimer is rendered**.
5. `AGE_RESTRICTED` (403) and `MINOR_DETECTED` (422): fail quietly with a neutral message. **Never mention age.**

### 6.4 Face Harmony (synchronous analysis)

| Method | Path | Body | Success |
|---|---|---|---|
| POST | `/api/v1/face-harmony` | `{ deviceId, lang: 'en'\|'tr', imageBase64, imageMime: 'image/jpeg' }` | `FaceHarmonyResult` |

- **Synchronous and slow.** The mobile app waits up to **120 s**. Use `AbortSignal.timeout(120_000)`. If you go through a BFF on Vercel, set `maxDuration` high enough on that route.
- It is **free** and uses no credits. It requires an **AI-processing consent checkbox** before analysis (`_aiConsent` in mobile).
- Treat errors as "busy" (show a retry CTA) when: HTTP 429/502/503/504, `code === 'MODEL_BUSY'`, or the message matches `/HTTP (429|500|502|503|504)|UNAVAILABLE|overloaded/i`. Other failures get a generic message. Timeouts and network errors are their own kinds.

```ts
export interface FaceHarmonyResult {
  status: 'limited' | string;   // 'limited' (or any quality issue) → UI shows the quality warning card; confirm full enum with backend
  quality: { observation: string; issues: string[] };
  dimensions: Array<{ id: DimensionId; observation: string; deviation: 'none'|'mild'|'moderate'|string;
                      alignmentScore: number; importance: 'low'|'medium'|'high'|string }>;
  recommendations: Array<{ procedureId: string; category: 'surgical'|'non_surgical'; reason: string;
                           deviation: string; priority: 'primary'|'secondary'|string; relevanceScore: number; importance: string }>;
  not_recommended: Array<{ procedureId: string; reason: string }>;   // note snake_case key
  disclaimer: string;
}
export type DimensionId = 'vertical_thirds'|'horizontal_fifths'|'lower_face'|'nose_chin'|'eyes'|'symmetry'|'skin';
```

Use the mobile client's parse defaults (it is tolerant of missing fields): `alignmentScore ?? 92`, `relevanceScore ?? 50`, `deviation ?? 'none'`, `importance ?? 'low'`, `status ?? 'limited'`. Validate with Zod using `.catch()` defaults.

**Face Harmony ID → catalog ID mapping** (needed for the "Simulate these" CTA):

```ts
export const HARMONY_TO_CATALOG: Record<string, string> = {
  nose_reshaping: 'rhinoplasty', facelift: 'facelift', eyelid_surgery: 'blepharoplasty',
  chin_surgery: 'genioplasty', cheek_contouring: 'buccal_fat_removal', ear_reshaping: 'otoplasty',
  neck_lift: 'neck_lift', brow_lift: 'brow_lift', lip_lift: 'lip_lift',
  botox_upper: 'botox_upper_face', jawline_slimming: 'botox_masseter', lip_filler: 'lip_filler',
  cheek_filler: 'cheek_filler', under_eye_filler: 'tear_trough_filler', chin_filler: 'chin_filler',
  laser_resurfacing: 'laser_resurfacing', pigmentation_treatment: 'pigment_laser', skin_boosters: 'skin_booster',
};
```

Dimension titles (en / tr): Vertical thirds / Dikey üç oran · Horizontal fifths / Yatay beş oran · Lower-face ratio / Alt yüz oranı · Nose–chin relationship / Burun–çene ilişkisi · Eye area / Göz bölgesi · Symmetry / Simetri · Skin appearance / Cilt görünümü.

### 6.5 Credits

| Method | Path | Query | Success |
|---|---|---|---|
| GET | `/api/v1/credits` | `deviceId`, `isPremium` | `{ credits: number }` |

- The UI shows "unlimited" when premium, otherwise `credits`. **Refresh** credits: on app start, before a procedure generation, and after every successful generation.
- Before a procedure generation, mobile does a pre-flight check: `if (!premium && credits <= 0) → paywall`. **Also** handle `CREDIT_REQUIRED` from the POST, because it can race.
- Mobile shows `1` before the first fetch returns. On the web, render a skeleton instead.

### 6.6 Job lifecycle (Aesthetic and Procedure)

```
POST start ──▶ 200 cached:true ──▶ GET job once ──▶ result
         └──▶ 202 queued ──▶ poll GET every 3s (max 40 attempts = 120s)
                               ├─ succeeded ─▶ refresh credits ─▶ result screen
                               ├─ failed    ─▶ message by errorCode
                               ├─ blocked   ─▶ "couldn't complete"
                               └─ timeout   ─▶ 408 "timed out" (job may still finish → visible in History)
```

Requirements for the web:

- **Idempotency:** send a fresh `requestId` (UUID v4) per user-initiated attempt. Reuse it if you retry the **same** attempt after a network error. Don't let a double click create two jobs: disable the button and dedupe in the mutation.
- **Survive a refresh:** after a 202, write `{ kind, jobId, startedAt }` to `sessionStorage`. On mount, resume polling if one exists. Mobile can't recover from this, but on the web users refresh and close tabs all the time.
- **Background tabs:** browsers throttle timers in hidden tabs. When `visibilitychange` fires, poll right away.
- **Signed URLs expire about 1 h after they're issued.** History uses a 50-minute TTL (`_kUrlTtlMinutes = 50`). Refetch the list when the tab gains focus or the data is older than 50 min, and never persist `resultUrl` for later.
- `CONCURRENT_LIMIT` (429): one job at a time per user. Block the start button while a job is in flight, across all tabs (use `BroadcastChannel`).

### 6.7 Reference client (BFF-friendly)

```ts
// lib/api/client.ts
const BASE = process.env.NEXT_PUBLIC_API_BASE ?? '/api/proxy'; // BFF recommended

async function request<T>(path: string, init?: RequestInit & { timeoutMs?: number }): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: { 'Content-Type': 'application/json', ...init?.headers },
    signal: init?.signal ?? AbortSignal.timeout(init?.timeoutMs ?? 30_000),
  });
  let body: unknown = null;
  try { body = await res.json(); } catch {}
  if (!res.ok) {
    const b = (body ?? {}) as ApiErrorBody;
    throw new ApiError(res.status, b.code, b.error ?? `HTTP ${res.status}`);
  }
  return body as T;
}

export async function pollUntilDone<T extends { status: string }>(
  fetchOnce: () => Promise<T>,
  { intervalMs = 3000, maxAttempts = 40, onStatus }: { intervalMs?: number; maxAttempts?: number; onStatus?: (s: string) => void } = {},
): Promise<T> {
  for (let i = 0; i < maxAttempts; i++) {
    const job = await fetchOnce();
    onStatus?.(job.status);
    if (['succeeded', 'failed', 'blocked'].includes(job.status)) return job;
    await new Promise(r => setTimeout(r, intervalMs));
  }
  throw new ApiError(408, undefined, 'Request timed out');
}
```

### 6.8 Error code → user message

All of these strings already exist in en/tr in `lib/core/l10n/strings.dart`. Reuse the keys.

| Code | l10n key | Notes |
|---|---|---|
| NO_FACE | `aeErrNoFace` | |
| MULTIPLE_FACES | `aeErrMultiFace` | |
| FACE_NOT_VISIBLE | `aeErrNotVisible` | |
| TOO_BLURRY | `aeErrBlurry` | |
| POOR_LIGHTING | `aeErrLighting` | |
| OBSTRUCTED | `aeErrObstructed` | |
| HEAVY_FILTER | `aeErrFilter` | |
| CONCURRENT_LIMIT | `aeErrConcurrent` | |
| OWNERSHIP_REQUIRED | `procErrOwnership` | |
| TOO_MANY_PROCEDURES | `procErrTooMany` | |
| MIXED_CATEGORIES | `procErrMixed` | |
| AGE_RESTRICTED | `procErrRestricted` | Neutral wording, never mention age |
| PUBLIC_FIGURE | `procErrPublicFigure` | |
| MODERATION_FETCH_ERROR, OUTPUT_MODERATION | `procErrModerationFetch` | Transient, so offer a retry |
| CREDIT_REQUIRED | – | Open the paywall instead of showing an error |
| MINOR_DETECTED, INAPPROPRIATE_CONTENT, other | `aeErrGeneric` | |

---

## 7. Local data model (port it 1:1 for v1)

Keep the **same keys and JSON shapes**. That makes a later server sync and an "import from app" path easy.

| Mobile key | Shape | Web storage |
|---|---|---|
| `device_id` | UUID v4 string | Cookie (`aura_did`, 2y, SameSite=Lax) + localStorage |
| `aura_settings_v1` | `{ locale: 'en'\|'tr'\|null, onboardingComplete, themeMode, notificationsEnabled, disclaimerAccepted, isPremium }` | localStorage. **`isPremium` must come from the server on the web**, never from storage |
| `aura_onboarding_profile_v1` | `OnboardingProfile` (below) | localStorage. Store the selfie as a Blob in IndexedDB, **not** as a path |
| `habits_tasks_v1` | `HabitTask[]` | localStorage |
| `habits_day_YYYY-MM-DD` | `{ [taskId]: true \| number, [taskId + '__routine']: boolean[] }` | localStorage (or one IndexedDB store keyed by date) |
| `aura_transformations_v1` | `TransformationItem[]` | Not needed (feature is dead, see Section 13) |

```ts
interface OnboardingProfile {
  ageRange: '18–24'|'25–34'|'35–44'|'45–54'|'55+'|null;        // note: en-dash "–"
  skinTone: 'light'|'medium_light'|'medium'|'medium_dark'|'dark'|'deep'|null;
  skinType: 'dry'|'oily'|'combo'|'sensitive'|'normal'|null;
  category: 'surgical'|'nonsurgical'|'makeup'|null;             // note: 'nonsurgical' here vs 'non_surgical' in API
  procedures: string[];        // onboarding-only IDs (see §13) — NOT catalog IDs
  goal: 'event'|'long_term'|'curious'|null;
  selfieLocalPath: string|null; // web: replace with selfieBlobKey
  faceHarmonyPicks: string[];   // catalog IDs (already mapped)
  resumeStep: OnboardingStep;
  completed: boolean;
}

type FocusArea = 'fitness'|'skin'|'mind'|'haircare'|'bodyCare'|'nutrition'|'sleep'|'wellness';
interface HabitTask {
  id: string; title: string; focusArea: FocusArea; minutes: number;
  goalType: 'habit'|'progress'; targetValue: number; unit: string; description: string; frequency: string;
}
```

**Habit statistics. Copy these exactly** (`habit_repository.dart`):

- `isComplete(task, date)`: for `habit`, the day value is `true`. For `progress`, the value is `>= targetValue`.
- `completionRateFor(date)` = completed tasks / all tasks (0 if there are no tasks). **Uses today's task list for past days.**
- `weekOverview` = rates for the last 7 days (oldest first).
- `auraScore` = mean of `weekOverview` × 100.
- `currentStreak`: count back from today, or from yesterday if today isn't 100% yet, through consecutive days at 100%. Look back up to 90 days.
- `bestStreak`: the longest run of 100% days in the last 90 days, and at least `currentStreak`.
- `completedDaysLast30` = days in the last 30 at 100%. `consistencyLast30` = mean rate over 30 days.
- Progress is clamped to 0–9999. Routine steps: when every step is ticked, the habit is auto-completed.
- Generate task IDs with `crypto.randomUUID()`. Mobile uses `microsecondsSinceEpoch`, which works but isn't great.

Use the **local** calendar date (not UTC) for `YYYY-MM-DD` keys, the same as mobile.

---

## 8. Screen-by-screen specification

### 8.1 Entry gating (`SplashScreen._navigate`)

```
if (!settings.disclaimerAccepted)  → Disclaimer (+18 checkbox) → on accept: save, then →
if (!settings.onboardingComplete)  → /start (resume at profile.resumeStep)
else                               → /app
```
- The disclaimer screen has the medical text (`disclaimerScreenTitle`, `disclaimerMedical`) and an "I confirm I'm 18+" checkbox. The accept button stays disabled until it's checked. "I'm under 18" blocks the user.
- On the web, enforce the gate with middleware using a cookie (`aura_gate=1`) so deep links into `/app/*` can't skip it.

### 8.2 Onboarding funnel (`glow_onboarding/`)

Order is the single source of truth in `onboarding_step.dart`:

| # | Step | Analytics name | Progress bar | Skippable | Content |
|---|---|---|---|---|---|
| 1 | welcome | `welcome` | – | – | Hero, preview reel (`ob_preview_reel.dart`), CTA |
| 2 | age | `age` | ✓ | – | 5 options (Section 7) |
| 3 | skinTone | `skin_tone` | ✓ | – | 6 swatches |
| 4 | skinType | `skin_type` | ✓ | – | 5 options |
| 5 | category | `category` | ✓ | – | surgical / nonsurgical / makeup. Changing it clears `procedures` |
| 6 | procedures | `procedures` | ✓ | – | Multi-select from the category list (haptic → none on web) |
| 7 | goal | `goal` | ✓ | – | event / long_term / curious |
| 8 | planSummary | `plan_summary` | ✓ | – | Summary rows + procedure chips |
| 9 | ahaMoment | `aha_moment` | ✓ | **✓** | Optional selfie + demo preview |
| 10 | permissions | `permissions` | ✓ | – | Mobile asks for notification, camera and photos. **Web: replace with a short "we'll need your camera" explainer.** Don't trigger the camera prompt here; ask for it in context |
| 11 | faceHarmony | `face_harmony` | ✓ | **✓** | Real AI analysis, multi-select picks → `faceHarmonyPicks` (mapped to catalog IDs) |
| 12 | socialProof | `social_proof` | – | – | Testimonials / ratings |
| 13 | paywall | `paywall` | – | – | Full screen, no shell chrome |

Behaviors:
- **No back navigation** (mobile blocks system back). On the web, block it softly: the browser back button goes to the previous step URL, which is fine and better for UX. Don't trap users.
- Save the profile with `resumeStep` on every `nextStep()` so a returning visitor resumes where they left off.
- Transitions: 280 ms crossfade.
- **On paywall close or purchase:** `completeOnboarding()`, then go to `/app`. **If `faceHarmonyPicks` isn't empty**, also open `/app/procedures/{category}?preselect=...` with the picks preselected (category = surgical if the first pick is a surgical catalog ID).

### 8.3 Glow Up home (`TodayTab`)

- Header + **credit banner** (unlimited / N credits / 0 → tap opens the paywall).
- Peek carousel (viewport fraction 0.74) of 5 cards. Use a horizontal snap scroller on mobile and a grid on desktop:

| Card | Title key | Image | Destination | Gate |
|---|---|---|---|---|
| Face Harmony | `faceHarmonyTitle` | `cards/kart-3.png` | `/app/face-harmony` | Free |
| Surgical | `gtCard1Title` | `cards/kart-1.png` | `/app/procedures/surgical` | Credits |
| Non-Surgical | `gtCard2Title` | `cards/kart-2.png` | `/app/procedures/non-surgical` | Credits |
| Glow Guide | `gtCard3Title` | `cards/kart-3.png` | `/app/glow-guide` | Credits |
| Spiritual | `gtCard7Title` | `cards/kart-6.png` | `/app/spiritual` | **Pro**, else paywall |

Card illustrations have a subtle tint and an animated **scan line**. Copy them in CSS.

### 8.4 Face Harmony (`face_harmony_screen.dart`, 2.1k LOC)

States: **empty** (hero card, viewfinder, "what we analyze", photo tips, "Free analysis · Uses no credits") → **photo selected** (preview + AI consent checkbox + Analyze) → **analyzing** (full-screen overlay: scan portrait, step bar, harmony ring, gradient `#FF788D → #E56BA8 → #B98AF0`) → **result** or **error card** (busy / network / timeout / failed, each with a retry).

Result layout:
1. Quality card (observation + issues).
2. Dimension section: 7 dimensions, each with a score ring, observation, deviation and importance badge.
3. Recommendations grouped **Surgical** / **Non-surgical**, each card multi-selectable (max = procedure limit constant), plus "select all".
4. A "no recommendation" card if the list is empty.
5. `not_recommended` list.
6. The disclaimer text from the response.
7. Sticky **Simulate CTA bar**. If the selection mixes categories, show a **category pick sheet** ("Surgical (n)" / "Non-surgical (n)") because one simulation can only cover one category. Then go to the catalog with the mapped catalog IDs preselected.

### 8.5 Procedure catalog and result

Catalog (`procedure_catalog_screen.dart`):
- Header with back, plus the **credit notice**.
- Procedure grid, fetched by category, with a selection counter `n/max`. Apply `initialProcedureIds ∩ available`.
- **Intensity selector:** three tiles `subtle / natural (default) / defined`.
- Photo card: camera or upload. Picking a new photo **resets ownership**.
- **Ownership checkbox** (required).
- Generate button: enabled only when there's a selection, a photo, ownership confirmed, and nothing is generating. Its label shows "unlimited / uses 1 credit / no credits".
- Flow: refresh credits → pre-flight paywall check → overlay (`estimatedSeconds: 45`, procedure variant) → start → poll → on success refresh credits, wait 280 ms, then **replace** the route with the result.

Result (`procedure_result_screen.dart`):
- A **draggable before/after split slider** with a divider handle and glass tags "Before"/"After". Both images are network images with loading and error states.
- A strip of the applied procedures + intensity chip.
- **Disclaimer block (mandatory).**
- Actions: **Save** (fetch the blob → download; on iOS Safari use `navigator.share({files})` because downloads to Photos are awkward) and **Share** (Web Share API with the URL, or copy the link). Note the URL expires in about 1 h, so ideally share a backend-generated public share page instead (a backlog item).

### 8.6 Glow Guide (makeup)

- `/app/glow-guide`: a carousel of 9 looks (3:4 photo, title, description, "Try" button).
- `/app/glow-guide/[styleId]`: **selfie guide** first (tips + 3 good and 3 bad sample photos from `assets/images/guide_*`), then the **standalone selfie screen**: preview area, pick photo, consent, then generate (overlay at 30 s). On `CREDIT_REQUIRED`, open the paywall.
- Result: the result image, a disclaimer banner, and an action bar (save, share, back).
- `intensity` isn't sent by the current mobile UI, so the server default applies. Keep the parameter available for a future slider.

### 8.7 History (`history_tab.dart`)

- Two tabs: **Procedures** and **Glow Guide**. Each one fetches `limit=50`. Paginate on the web with infinite scroll on `offset`.
- Card: thumbnail (`resultUrl`), label (style name via the `styleId → ggStyleNTitle` map, or the procedure names), an intensity tag, the date, and an overflow menu with **Delete** (confirmation sheet → DELETE → remove optimistically).
- Tap opens the matching result screen.
- Empty state with a CTA (switches to the Glow Up tab), and an error state with a retry.
- Refetch on focus or when the data is older than 50 min, because signed URLs expire.
- Favorites: the API supports them (`PATCH .../favorite`), but the mobile UI doesn't use them yet. Optional for the web.

### 8.8 Habits (`habits_tab.dart` + widgets + `content/`)

- KPI header: daily progress (done / total), current streak, best streak, Aura score.
- Category filter chips (by `FocusArea`).
- A **daily focus card** (the next incomplete task).
- The task list. Tapping a task opens the **habit detail sheet**:
  - Facts (minutes, frequency, focus).
  - For `progress` goals, a progress tracker (stepper or slider up to `targetValue` + unit).
  - **Routine steps** from `routine_profiles.dart` (`HabitRoutineProfile.forTask` matches keywords in the title, in EN and TR). Ticking every step completes the habit.
  - **Insights** (`content/habit_insights.dart`: bilingual points and steps).
  - Workout and ritual guide (`content/workout_guides.dart`, `ritual_guides.dart`) with a cover image from `assets/habits/*`.
- **Week card** (7-day bars) and a **30-day consistency card**.
- **Add task sheet:** a "Suggestions" tab (26 bilingual presets in `habit_suggestions.dart`, grouped Skin / Fitness / Wellness, already-added ones disabled) and a "Custom" tab (title, focus area, minutes, goal type, target + unit, frequency).
- **Workout player:** a full-screen timer with phases `prepare → work → rest` per move, segment progress, a ring painter, pause/resume and skip, an exit confirmation, and a finished screen. **Request the Screen Wake Lock** while it runs and release it on exit or visibility change.

> All the habit content (insights, guides, routines, suggestions) is bilingual Dart constants. Write a one-off script that exports it to JSON (`/content/habits/*.json`) so the web and a future CMS share one source.

### 8.9 Profile and settings

- **Profile header:** avatar, display name (`prUser`), a Premium/Free tag, and an **upgrade banner** for free users that opens the paywall.
- **Edit profile:** edit the onboarding answers (age range, skin tone, skin type, category, goal) through picker sheets. Commit on Save.
- **Gallery** (before/after transformations with category filter and fullscreen viewer): see Section 13. In the mobile code it's never filled. For the web, **build it on top of the History API** (favorites and recent results) instead of local storage.
- **Settings:**
  - Premium card. "Manage" goes to the **Stripe Customer Portal** on the web (mobile always opens the App Store URL, even on Android, which is a bug).
  - Community: share the app (Web Share API) and rate (show both store links).
  - Preferences: **language** (en/tr; updates the route locale).
  - Legal: Privacy `https://www.justpublisher.com/aura/privacy`, Terms `.../aura/terms`, KVKK `.../aura/kvkk`, plus a contact email (currently a personal Proton address hardcoded in the app; switch to a support@ alias).
  - Data: **Clear app data** (removes everything except settings) and **Reset app** (removes everything, then sends the user back to onboarding). On the web, also call a backend "delete my data" endpoint once accounts exist (GDPR/KVKK).
  - **New for the web:** account (email, sign out, delete account) and cookie preferences.

### 8.10 Paywall (`paywall_screen.dart`)

- Top bar with a close button. Close is **always** possible. Onboarding passes an `onClose` that completes onboarding.
- Hero, then 4 feature rows: `pwFeat4` "Unlimited simulations & previews", `pwFeat1` "Full analysis breakdown", `pwFeat2` "Custom glow up plan", `pwFeat3` "Spiritual Deep Dive content".
- **Plan selector:** shown when there's more than one plan. Default = monthly. Order: weekly, monthly, yearly.
- **Auto-renewal disclosure:** price, period, renews automatically, cancel anytime, how to cancel. Required by the stores and by EU/TR/US consumer law on the web too.
- CTA, then **Restore**. On the web, Restore becomes "Already subscribed? Log in".
- Footer links: Privacy and Terms.
- Log `paywall_viewed`, plus checkout_started, purchase_success and purchase_cancel.

---

## 9. Camera and image pipeline (web)

The mobile app has a custom selfie camera (`selfie_camera_screen.dart`). It shows a **mirrored preview** and a face-guide oval, and it **saves the photo mirrored** so the result matches what the user saw. Then it downsizes and re-encodes to JPEG.

Web implementation:

1. **Primary:** `<SelfieCamera>` using `navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user', width: { ideal: 1920 } } })`.
   - Preview: `<video style="transform: scaleX(-1)">` with an SVG face-guide overlay.
   - Capture: draw to a canvas with `ctx.translate(w,0); ctx.scale(-1,1)` for the front camera so it matches mobile.
   - A front/back switch button.
   - Handle `NotAllowedError` (show how to enable the camera) and `NotFoundError` (desktop with no camera, so fall back to upload).
2. **Fallback / upload:** `<input type="file" accept="image/*">`. Don't set `capture`, so users can choose from their library.
3. **Normalize every image** (shared util):
   - Decode with `createImageBitmap(file, { imageOrientation: 'from-image' })` to respect EXIF.
   - HEIC: Safari decodes it natively. On other browsers, lazy-load `heic2any`.
   - Scale so the **longest edge is ≤ 1536 px**.
   - `canvas.toBlob(cb, 'image/jpeg', 0.85)` → base64 **without** the prefix.
   - Reject files over 15 MB before decoding.
4. Keep the original blob in memory or IndexedDB for the before/after preview. Never upload anywhere other than the API.
5. Camera access requires **HTTPS**. Instagram and TikTok in-app browsers on iOS may block `getUserMedia`. Detect that and show "Open in Safari" or fall back to upload.

---

## 10. Monetization mapping

| Platform | Product | Plans |
|---|---|---|
| iOS | `auraglowupmonthlysub` | Monthly only |
| Android | `aura_pro` | Base plans `aura-weekly`, `aura-monthly`, `aura-yearly` |
| **Web (new)** | Stripe Products → RevenueCat entitlement **`pro`** | Weekly / Monthly / Yearly (+ intro/trial experiments) |

- One entitlement ID (`pro`) across all platforms. The client only ever asks "is the user pro?" from your BFF or RevenueCat, never from localStorage.
- Webhooks are the source of truth. The post-purchase redirect page must **poll the entitlement** (it may take a few seconds) before unlocking.
- Support refunds, cancellations and a grace period through the webhooks.
- Taxes: use Stripe Tax or RevenueCat Web Billing tax handling. Turkey, EU VAT and US sales tax all apply.

---

## 11. Design system (port these tokens)

Source: `lib/core/theme/app_theme.dart`, `lib/core/theme/glow_tokens.dart`.

> ⚠️ `.claude/DesignSystem.md` / `design-system.md` describe a **web admin panel** (canvas/black/blue, General Sans). **Do not use them for the consumer web app.** The consumer brand is the pink/plum system below.

```css
:root {
  /* Brand */
  --primary: #FF788D;          /* kPrimary / accent */
  --primary-strong: #D8536A;   /* accentStrong */
  --lilac: #B98AF0;
  --bg: #FFF2F2;               /* kBackground — main canvas */
  --canvas-beige: #F3F2EF;     /* kCanvas — onboarding & disclaimer */
  --surface: #FFFFFF;
  --tint: #FFEEF1;             /* icon wells, soft fills */
  --border: #FFDADA;           /* kSoft */
  --track: #F6E3E6;            /* progress / segmented tracks */
  --ink: #3D1530;              /* kDark — plum, all primary text in tabs */
  --ink-sub: rgb(61 21 48 / .58);
  --ink-faint: rgb(61 21 48 / .40);
  --ink-onboarding: #0A0A0A;   /* kInk — onboarding text */
  --ink-onboarding-sub: #6B6B6B;
  /* Status */
  --success: #3E8A5E; --success-tint: #EAF5EE;
  --warning: #C18A3C; --warning-tint: #FFF4E3;
  --danger:  #E0475B;
  /* Gradients */
  --gradient-brand: linear-gradient(135deg, #FF9AAE, #FF788D, #E56BA8);
  --gradient-harmony: linear-gradient(135deg, #FF788D, #E56BA8, #B98AF0);
  /* Radii */
  --r-xs: 12px; --r-sm: 16px; --r-md: 22px; --r-lg: 28px; --r-pill: 999px;
  --r-button: 14px;            /* filled buttons, min-height 52px */
  /* Spacing */
  --page-x: 20px; --section-gap: 28px;
  /* Shadows (pink-tinted) */
  --sh-soft:   0 6px 16px rgb(255 120 141 / .10);
  --sh-card:   0 10px 26px rgb(255 120 141 / .16);
  --sh-raised: 0 8px 20px rgb(255 120 141 / .35);
}
```

Typography: the **system font stack**. `google_fonts` is a dependency but never used.

| Token | Size / weight / tracking / line-height |
|---|---|
| pageTitle | 34px / 900 / -1.1px / 1.05 |
| pageSubtitle | 15px / 500 / – / 1.4, ink-sub |
| sectionTitle | 19px / 800 / -0.4px |
| cardTitle | 15px / 800 / -0.2px |
| body | 14px / 400 / – / 1.4, ink-sub |
| caption | 12.5px / 400 / – / 1.35, ink-sub |
| label | 13px / 700 |

Bottom nav: white at 75% opacity + backdrop blur, top border primary/20, an upward pink shadow, and an indicator color `#FF788D` at ~19% alpha. Icons (Material): `auto_awesome`, `history`, `checklist`, `person`. Use Lucide or Material Symbols equivalents.

**Assets to copy** from `/assets`: `aura-plus-icon.png`, `aura-plus.png`, `cards/kart-1..6.png`, `glow_looks/*.jpg` (10), `habits/*.jpg` (24), `images/guide_good_1..3.png`, `guide_bad_1..3.png`, `girl_first.png`, `girl_second.png`, `kiss_revised.png`, `sounds/kiss.wav`. Convert them to **AVIF/WebP** with `next/image`, because the JPEGs are heavy for an ad landing page.

Motion: 280 ms crossfades (onboarding), 380–420 ms fades (route changes), a slide-up for the paywall. Respect `prefers-reduced-motion`.

---

## 12. Internationalization

- `lib/core/l10n/strings.dart` has about **960 keys** in `{ en, tr }` form. **Write a script** to export them to `messages/en.json` and `messages/tr.json` (parse the Dart map with a regex, or run a tiny Dart script that `jsonEncode`s `S._strings`). Keep the **key names identical** so both platforms share copy.
- Other bilingual content lives inline in Dart: habit content, routine profiles, suggestions, Face Harmony dimension titles and a few `l == 'tr' ? … : …` ternaries. Export those too.
- Default locale is `en`. On the first web visit, pick `tr` if `Accept-Language` starts with `tr`. Use routes like `/tr/...`.
- Pass the active locale to Face Harmony as `lang`, because the server returns localized text.
- ⚠️ One l10n key in `s04_skin_type_screen.dart` (`obTypeCombоSub`) appears to contain a **Cyrillic "о"** homoglyph. Check it during export, because the lookup will miss.

---

## 13. Known issues in the mobile app (don't port these, and report them upstream)

| # | Issue | Where | Web action |
|---|---|---|---|
| 1 | **The server trusts `isPremium` sent by the client.** No receipt validation | `aesthetic_service.dart`, `procedure_service.dart`, `credit_service.dart` | Entitlement on the server (Section 5). **Blocks the web launch** |
| 2 | Max procedures: the UI allows **6**, the backend doc says **3** (`TOO_MANY_PROCEDURES`) | `procedure_catalog_screen.dart`, `face_harmony_screen.dart` | Confirm with the backend. Use one constant |
| 3 | The integration docs say `/v1/...`. The real path is `/api/v1/...` | `flutter-*-integration.md` | Use `/api/v1` |
| 4 | Aesthetic styles are hardcoded on the client and `GET /styles` is never called. The ETag cache the docs recommend isn't implemented | `glow_guide_screen.dart` | Fetch the styles, with local images as fallback |
| 5 | **The Profile gallery is never populated.** `TransformationItem` is never created and `addItem` is never called | `profile/*`, `transformation_repository.dart` | Build the gallery from History/favorites |
| 6 | Onboarding procedure IDs (`liposuction`, `breast`, `botox`, `fillers`, `contouring`…) **don't match catalog IDs**, so those picks can't drive a simulation. Only `faceHarmonyPicks` do | `onboarding_step.dart` | Align them with catalog IDs, or treat them as interest tags for personalization |
| 7 | Category naming is inconsistent: `nonsurgical` (onboarding) vs `non_surgical` (API) | onboarding vs API | Normalize at the boundary |
| 8 | "Manage subscription" always opens the App Store, even on Android | `settings_screen.dart` | Stripe Portal on the web |
| 9 | Notification permission is requested, but no notification system exists | `s10_permissions_screen.dart` | Skip on the web for v1. Consider Web Push for habit reminders later |
| 10 | `themeMode` is persisted but the app forces light mode | `main.dart` | Light only. Ignore the field |
| 11 | Credits show `1` before the first fetch | `credit_service.dart` | Skeleton until loaded |
| 12 | Habits only load the last 90 days, and past completion rates use the **current** task list | `habit_repository.dart` | Copy for parity in v1. Store task snapshots per day when you move to server sync |
| 13 | `onboarding_flow.dart` (575 LOC) is a legacy flow no longer reachable from routing | `features/onboarding/` | Ignore |
| 14 | A personal contact email is hardcoded | `settings_screen.dart` | Use a support alias |
| 15 | Saving a result after the signed URL expires (~1 h) fails silently with "save error" | result screens | Refetch the job to get fresh URLs, then save |
| 16 | `.claude/aura_ios_update.md` says "no IAP in this release", but IAP is implemented | docs | Trust the code |

---

## 14. Compliance, safety and legal (non-negotiable)

1. **18+ only.** Gate at entry. Never mention age in error messages (`AGE_RESTRICTED`, `MINOR_DETECTED`).
2. **Medical disclaimer** at first launch. The **procedure result disclaimer must render before or alongside the image** whenever `disclaimer.required`. Use the backend key `disclaimer.procedurePreview`, with this text from the backend docs: *"This image is an AI-generated visualization. It does not show a real procedure result and is not medical advice or a guarantee of results. Consult a licensed physician before deciding on any aesthetic procedure."* (TR version in `flutter-procedure-integration.md`.)
3. **Photo ownership confirmation** before every procedure preview.
4. **AI-processing consent** before Face Harmony and before generations.
5. **Privacy:** photos go to the backend → fal.ai / AI model providers → Supabase storage (signed URLs). The privacy policy **must** say so. Users can delete their results (DELETE endpoints). Add "delete all my data" for GDPR/KVKK.
6. **Cookie consent** (new for the web). Load ad pixels only after consent in the EU/UK/TR. Use server-side CAPI with consent flags.
7. **Subscription law:** clear price and renewal terms before checkout, easy online cancellation (the FTC "click-to-cancel" principle, the EU 14-day withdrawal rules for digital content and how to waive them, and Turkish distance-sales regulation). Have legal review the paywall copy.
8. **Ads policy:** Meta and TikTok restrict cosmetic surgery ads (often 18+ targeting and no "before/after" creatives). Landing pages must match the ad claims. This affects the funnel's creative, not the code. Flag it to marketing.
9. **Accessibility:** WCAG 2.2 AA. The pink `#FF788D` on white is ~2.6:1, so **never use it for body text**. Use `--primary-strong` or plum ink for text and keep pink for fills and large display.

---

## 15. Analytics and tracking plan

Port the mobile `AnalyticsService` interface and extend it:

| Event | Props | Source |
|---|---|---|
| `ob_step_viewed` / `ob_step_answered` / `ob_step_skipped` | `step` (analytics name from Section 8.2), answer | existing |
| `ob_selfie_action` | `taken \| skipped` | existing |
| `ob_permission_granted/denied` | `camera` | existing (web: camera only) |
| `ob_completed` | – | existing |
| `paywall_viewed` | `source` (onboarding/credits/spiritual/profile/settings), `plans_shown` | existing + props |
| `checkout_started` / `purchase_success` / `purchase_failed` | plan, price, currency, trial | **new** |
| `account_created` | method | **new** |
| `app_download_clicked` | store, placement | **new** (the Web2App KPI) |
| `face_harmony_started/succeeded/failed` | error kind, duration | **new** |
| `generation_started/succeeded/failed` | kind (aesthetic/procedure), ids, intensity, cached, errorCode, duration | **new** |
| `habit_added/completed`, `workout_completed` | focus area | **new** |

- Capture `utm_*`, `fbclid`, `ttclid`, `gclid` and referrer on the first landing. Persist them and attach them to the account and to Stripe `metadata`.
- Fire `Purchase` server-side (Meta CAPI / TikTok Events API) from the payment webhook. Deduplicate with the browser pixel using a shared `event_id`.
- Funnel KPIs: landing → quiz start → face-harmony completion → paywall view → purchase → app install → D1/D7 retention.

---

## 16. Suggested project structure

```
web/
├── app/
│   ├── [locale]/
│   │   ├── (marketing)/page.tsx              # SSR landing
│   │   ├── start/[step]/page.tsx             # onboarding funnel
│   │   ├── welcome/disclaimer/page.tsx
│   │   ├── paywall/page.tsx
│   │   ├── get-the-app/page.tsx
│   │   ├── login/page.tsx
│   │   └── app/
│   │       ├── layout.tsx                    # shell: bottom nav / sidebar
│   │       ├── page.tsx                      # Glow Up home
│   │       ├── face-harmony/page.tsx
│   │       ├── procedures/[category]/page.tsx
│   │       ├── procedures/result/[id]/page.tsx
│   │       ├── glow-guide/(...)
│   │       ├── history/page.tsx
│   │       ├── habits/(...)
│   │       ├── profile/(...)
│   │       ├── spiritual/page.tsx
│   │       └── settings/page.tsx
│   └── api/
│       ├── proxy/[...path]/route.ts          # BFF → fal-proxy (auth, deviceId cookie, rate limit)
│       └── webhooks/(stripe|revenuecat)/route.ts
├── features/                                 # mirrors Flutter features/
│   ├── onboarding/ face-harmony/ procedures/ glow-guide/ history/ habits/ profile/ paywall/ settings/
├── lib/
│   ├── api/ (client.ts, types.ts, aesthetic.ts, procedures.ts, faceHarmony.ts, credits.ts, schemas.ts)
│   ├── image/ (normalize.ts, camera.ts)
│   ├── stores/ (settings.ts, onboarding.ts, habits.ts)   # zustand persist, same keys as mobile
│   ├── analytics/
│   └── entitlement/
├── content/habits/*.json                     # exported from Dart
├── messages/en.json, tr.json                 # exported from strings.dart
└── public/assets/...                         # optimized copies
```

---

## 17. Delivery plan

| Phase | Scope | Exit criteria |
|---|---|---|
| **0. Foundations (1 wk)** | Repo, tokens, i18n export, asset pipeline, API client + Zod schemas, BFF proxy, deviceId cookie, Sentry/PostHog | Can call every endpoint from the BFF in staging |
| **0b. Backend (parallel)** | Accounts, device linking, server entitlement, ignore client `isPremium`, webhooks, confirm the procedure limit | `isPremium:true` from an unentitled client gets refused |
| **1. Funnel MVP (2–3 wks)** | Disclaimer gate, 13-step onboarding, Face Harmony, web paywall + checkout, account creation, `/get-the-app` | Paid ad traffic can buy, and the same login unlocks Pro in the mobile app |
| **2. Core product (2–3 wks)** | Glow Up home, procedures (catalog → result), Glow Guide, credits, History | Parity with mobile for all AI features, plus refresh-safe job polling |
| **3. Habits & profile (2 wks)** | Habits (all sheets, workout player), profile/edit, settings, spiritual | Habit stats match the mobile formulas (unit tests) |
| **4. Hardening (1 wk)** | a11y, perf (LCP < 2.5 s on 4G), in-app browser QA, legal review, analytics QA, A/B paywall infra | Release checklist green |

---

## 18. QA checklist

- [ ] iOS Safari 17+, Chrome Android, **Instagram and TikTok in-app browsers**, desktop Chrome/Safari/Firefox/Edge.
- [ ] Camera: allow, deny, no camera, front/back switch, mirrored capture matches preview, EXIF-rotated uploads, HEIC uploads, files over 15 MB.
- [ ] Every error code in Section 6.8 shows the right message (mock them with MSW).
- [ ] Refresh mid-generation resumes polling. Two tabs can't start two jobs.
- [ ] Results and History still load after the signed URLs expire (wait 60 min or mock it).
- [ ] Mixed-category Face Harmony picks show the category picker.
- [ ] The paywall can always be closed. Restore/login works. Entitlement is reflected in under 10 s after checkout.
- [ ] An unentitled user faking `isPremium` gets refused by the backend.
- [ ] Clear data and reset app behave like mobile. Delete account removes server data.
- [ ] en/tr: no missing keys (CI check for key parity).
- [ ] Lighthouse ≥ 90 performance and accessibility on the landing and `/start` pages.
- [ ] Unit tests for streak, Aura score and consistency against fixture data copied from mobile.

---

## 19. Open questions for product and backend

1. Max procedures per preview: **3 or 6**?
2. Who owns the account system: the existing Supabase project, or a new auth provider? Is there a timeline for the mobile apps to add sign-in so web purchases unlock there?
3. RevenueCat Web Billing or direct Stripe?
4. Web pricing and trials: the same as Android (weekly/monthly/yearly) or different?
5. Do free web users get the same 1 credit as mobile? Is it per device or per account (abuse vector: clearing cookies gives new credits)? **Recommendation:** credits per account, plus device fingerprint and IP rate limiting for anonymous users.
6. Should habits sync to the server in v1, or stay local (parity) until v2?
7. Should the result Share action produce a public, expiring share page (better for virality) instead of a raw signed URL?
8. Legal sign-off on paywall copy, the disclaimer and the privacy policy update (web + AI processors + Stripe).

---

*Prepared from a full review of the Flutter codebase: data layer, services, repositories, models, routing, all feature modules, and the in-repo integration docs. File references point at `lib/...` in the `auraglowup` project so you can check any behavior against the source.*
