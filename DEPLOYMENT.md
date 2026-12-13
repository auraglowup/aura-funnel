# Deploy notları (Vercel / Netlify)

Tarih: 2026-12-12. Proje: aura-funnel (Next.js 15.5, next-intl, Node ≥ 20.19)

## TL;DR

- **Sürükle-bırak ile deploy edilemez** (ne Vercel'de ne Netlify Drop'ta). Proje statik site değil.
- **Önerilen:** Vercel. Git import ya da `vercel --prod`.
- **Netlify** doğru yöntemle (Git/CLI) bile Face Harmony'de büyük ihtimalle timeout verir (~120 sn'lik senkron istek).

## Kodun durumu (2026-12-12 kontrolü)

| Kontrol | Sonuç |
|---|---|
| `npm run typecheck` | ✅ temiz |
| `npm run lint` | ✅ temiz |
| `npm test` | ✅ 29 dosya, 201 test geçti |
| `npm run build` | ✅ başarılı (Node 20.19.6) |

Deploy öncesi tekrar çalıştır: `npm run lint && npm run typecheck && npm test && npm run build`

## Neden sürükle-bırak olmuyor

Build çıktısı sunucu tarafında çalışan parçalar içeriyor:

- **Middleware** (`src/middleware.ts`): 18+ kapısı, httpOnly `aura_did` deviceId cookie'si, A/B ataması ve dil yönlendirmesi. Her istekte sunucuda çalışıyor.
- **7 API route'u (BFF)**: `/api/proxy/[...path]`, `/api/entitlement`, `/api/billing/*`, `/api/auth/magic-link`, `/api/gate`, `/api/lead`. Tarayıcı backend'e sadece bunlar üzerinden ulaşıyor. Pro kontrolü (`402 PRO_REQUIRED`) de burada.
- **Güvenlik başlıkları** (CSP, HSTS): `next.config.ts` → `headers()`.

Bu yüzden:

- `.next` klasörü hosting'e yüklenecek bir çıktı değil, `next start` ile çalışmak için var.
- Netlify Drop sadece statik dosya sunuyor. Middleware ve API'ler çalışmaz, funnel ilk adımda kırılır.
- Vercel'de bildiğim kadarıyla build klasörünü sürükle-bırak diye bir özellik yok (güncel dokümandan doğrulanmadı).
- `output: 'export'` (statik export) da çözüm değil. Middleware ve API route'larını desteklemiyor, paywall güvenliğinden vazgeçmek gerekir.

## Vercel'e deploy (önerilen)

### Seçenek A: Git import (en iyisi)

1. Repo'da henüz commit yok: ilk commit'i at, GitHub'a push et.
2. Vercel → **New Project** → **Import** → repo'yu seç. Framework Next.js olarak otomatik tanınır.
3. Aşağıdaki env değişkenlerini ekle, deploy et.
4. Artı: her push'ta preview deploy.

### Seçenek B: Vercel CLI (Git olmadan)

```bash
npm i -g vercel
vercel login
vercel            # ilk seferde projeyi oluşturur/bağlar → preview deploy
vercel --prod     # production
```

### Seçenek C: Lokalde build alıp yükle (sürükle-bırak'a en yakın yol)

```bash
vercel pull --yes --environment=production
vercel build --prod
vercel deploy --prebuilt --prod
```

`.vercel/output` klasörünü (Build Output API) yükler. Fonksiyonlar ve middleware de onunla birlikte gider.

## Vercel proje ayarları

### Environment Variables (Settings → Environment Variables)

| Değişken | Not |
|---|---|
| `UPSTREAM_API_BASE` | ⚠️ Tanımlanmazsa varsayılan **production** backend: `https://fal-proxy-nine.vercel.app`. Bilerek seç. |
| `NEXT_PUBLIC_MEDIA_ORIGINS` | Varsayılan `https://*.supabase.co`. Sonuç görselleri başka host'tan geliyorsa ekle, yoksa CSP engeller. |
| `EXPERIMENT_OVERRIDES` | Production'da **tanımlama** (QA override'ı açar). |
| `NEXT_PUBLIC_SENTRY_DSN`, `NEXT_PUBLIC_POSTHOG_KEY`, `NEXT_PUBLIC_POSTHOG_HOST` | Opsiyonel. Boşken loglar sadece console'a gider. |

> `NEXT_PUBLIC_*` değişkenleri build sırasında koda gömülür. Değiştirince yeniden deploy gerekir.

### Diğer

- **Node sürümü:** 20.x ya da 22.x (CI 22 kullanıyor).
- **Function süresi:** `src/app/api/proxy/[...path]/route.ts` → `maxDuration = 130` (Face Harmony ~120 sn sürüyor). Planın (Hobby/Pro) bu süreye izin verdiğini deploy sonrası doğrula.
- **İstek boyutu:** Görseller 1536 px JPEG (q=0.85) olarak gönderiliyor, Vercel'in 4.5 MB gövde sınırının altında. Sorun yok.

## Netlify

- **Netlify Drop (sürükle-bırak): ❌ çalışmaz.** Sadece statik dosya sunuyor.
- **Git import / `netlify deploy --build --prod`:** Next.js adaptörü (OpenNext tabanlı) çalışır, middleware ve API'ler deploy olur. **Ama:**
  - Face Harmony isteği **senkron ve ~120 sn**. Netlify'da senkron fonksiyon süre sınırı bunun çok altında (yaklaşık 30–60 sn, güncel değeri dokümandan kontrol et).
  - Sonuç: zorunlu son onboarding adımı timeout olur, kullanıcı paywall'a ulaşamaz.
  - Çözüm için iki yol var: backend'i async'e çevirmek (başlat → polling, diğer işler zaten böyle çalışıyor) ya da proxy'yi background function'a taşımak. İkisi de mimari değişiklik.

## Deploy'u engellemeyen ama bilinmesi gerekenler

- **Auth ve billing sağlayıcısı seçilmedi.** Login ve checkout `503` dönüyor, gerçek ödeme alınamaz. Bkz. `src/config/pending-decisions.ts`.
- **Rate limiting her instance'ın kendi belleğinde.** Serverless'ta çok instance olacağı için pratikte etkisi zayıf. Production'da ortak bir store gerekli (örn. Upstash Redis).
- **Bekleyen kalemler:** `RELEASE_CHECKLIST.md` → hukuk onayı, gerçek cihaz testleri (iOS Safari, Instagram/TikTok in-app kamera), Lighthouse ölçümü (deploy edilmiş preview üzerinde).

## Gece yapılacaklar listesi

- [ ] `npm run lint && npm run typecheck && npm test && npm run build` → hepsi yeşil
- [ ] Hangi backend'e bağlanacağına karar ver (`UPSTREAM_API_BASE`)
- [ ] İlk commit + GitHub'a push (Git import seçilecekse)
- [ ] Vercel'de proje oluştur, env değişkenlerini gir, Node sürümünü seç
- [ ] Preview deploy al
- [ ] Preview'da test et:
  - [ ] `/start` açılıyor, disclaimer / 18+ kapısı yönlendiriyor (middleware çalışıyor)
  - [ ] DevTools → Application → Cookies: `aura_did` ve `aura_exp_*` set ediliyor
  - [ ] Response header'larında CSP ve HSTS var
  - [ ] Quiz → foto → **Face Harmony sonucu dönüyor** (~120 sn, timeout yok)
  - [ ] Sonuç görselleri yükleniyor (CSP engeli yok)
  - [ ] Paywall açılıyor (checkout'un 503 dönmesi şimdilik beklenen davranış)
  - [ ] `/tr/...` rotaları çalışıyor
- [ ] Lighthouse (mobil) → landing ve `/start` için ≥ 90 mı?
- [ ] Her şey tamamsa `vercel --prod` ya da Vercel'de Promote to Production
