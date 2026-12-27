# Arsitektur

Satu aplikasi Next.js. Halaman dirender statis dan diperbarui berkala, sehingga cepat, mudah di-cache, dan tetap hidup saat backend mati.

## Stack dan versi

Diperiksa di npm pada 2026-12-26. Versi dipasang persis (tanpa `^`) dan lockfile di-commit.

| Paket | Versi | Catatan |
| --- | --- | --- |
| Node.js | 24 LTS | CI, Docker, Vercel, dikunci lewat `engines`. Lokal boleh 22.13 ke atas, dengan peringatan dari pnpm |
| pnpm | 12.28.0 | Lewat field `packageManager`. Di Vercel butuh `ENABLE_EXPERIMENTAL_COREPACK=1` |
| next | 16.5.3 | App Router, `output: 'standalone'` |
| react, react-dom | 19.3.1 | Sudah berisi `<ViewTransition>`. Naik setelah diuji |
| typescript | **6.0.3** | Jangan naik ke 7. `typescript-eslint` membatasi `<6.1` |
| tailwindcss, @tailwindcss/postcss | 4.3.5 | Konfigurasi di CSS |
| shadcn (CLI) | 4.24.1 | Dijalankan lewat `pnpm dlx`, komponen disalin ke repo |
| next-intl | 4.17.5 | ID dan EN |
| next-themes | 0.4.6 | Tema |
| zod | 4.6.7 | Validasi |
| @hey-api/openapi-ts | 0.99.0 | Generator tipe dan Zod. `openapi-typescript` hanya mendukung TypeScript 5 |
| gsap, @gsap/react | 3.15.1, 2.1.2 | Termasuk ScrollTrigger dan SplitText |
| cockatiel | 4.0.0 | Timeout, retry, circuit breaker |
| @upstash/ratelimit, @upstash/redis | 2.2.4, 1.41.1 | Rate limit bersama antar instance |
| @marsidev/react-turnstile | 1.7.0 | Widget Turnstile |
| react-markdown, remark-gfm | 10.1.0, 4.0.1 | Artikel dan dokumen hukum, tanpa HTML mentah. GFM untuk tabel |
| lucide-react | 1.96.0 | Ikon |
| server-only | 0.0.1 | Penjaga batas server |
| radix-ui, class-variance-authority, clsx, tailwind-merge, tw-animate-css, sonner | 1.9.1, 0.7.1, 2.1.1, 3.7.3, 1.5.0, 2.0.8 | Bawaan komponen shadcn |
| eslint, eslint-config-next | 9.39.5, 16.5.3 | |
| prettier, prettier-plugin-tailwindcss | 3.10.3, 0.8.1 | |
| @redocly/cli | 2.99.0 | Lint OpenAPI |
| @types/node, @types/react, @types/react-dom | 24.19.5, 19.3.4, 19.3.0 | |
| vitest, @playwright/test, @axe-core/playwright | 5.1.2, 1.66.1, 4.14.1 | |

Komponen shadcn memakai primitif Radix. Paket pendukungnya ada di tabel.

Tidak dipasang karena belum ada kebutuhan: state manager, TanStack Query, react-hook-form, MSW, Storybook, monorepo, pino.

## Struktur folder

```text
.
├── AGENTS.md, CLAUDE.md, DESIGN.md, README.md
├── docs/                    Rencana, kontrak, keputusan
├── messages/{id,en}.json    Copy antarmuka dan halaman
├── content/legal/           Dokumen hukum
├── public/                  Aset statis
├── e2e/                     Playwright
├── deploy/                  Caddyfile dan compose
└── src/
    ├── proxy.ts             Locale routing saja
    ├── app/
    │   ├── [locale]/        Semua halaman
    │   ├── api/             leads, waitlist, health
    │   ├── globals.css      Token desain
    │   └── sitemap.ts, robots.ts, manifest.ts
    ├── assets/              Font untuk gambar OG
    ├── components/
    │   ├── ui/              shadcn
    │   ├── layout/          Header, Footer, Section, Container
    │   ├── sections/        Blok halaman
    │   ├── forms/           LeadForm, WaitlistForm
    │   └── motion/          Pembungkus GSAP
    ├── server/              Setiap file mengimpor `server-only`
    │   ├── submit.ts        Handler bersama untuk kedua form
    │   ├── api/             client.ts, content.ts, leads.ts, generated/
    │   ├── mock/            handler.ts, fixtures/
    │   └── guard/           turnstile, rate-limit, origin, client-ip
    ├── i18n/
    ├── config/              site.ts, env.ts
    └── lib/                 Fungsi murni kecil
```

Aturan import: `components` tidak mengimpor `server`. Halaman di `app` mengambil data dari `server/api/content.ts` dan mengoperkannya sebagai props. `server/api/generated/` tidak diedit tangan.

Komponen yang hanya dipakai satu halaman tetap di samping `page.tsx`. Pindahkan ke `components` saat halaman kedua memakainya.

## Rendering dan data

- Semua halaman statis dengan `revalidate = 3600`. Slug lewat `generateStaticParams`.
- Locale dibaca dari `next/root-params` di `src/i18n/request.ts`, jadi halaman tetap statis tanpa `setRequestLocale`. `next/root-params` belum bisa dipakai di route handler dan Client Component.
- Jangan membaca `cookies()`, `headers()`, atau `searchParams` di Server Component halaman. Filter industri pada `/work` berjalan di client atas enam item yang sudah dirender.
- `src/server/api/client.ts` adalah satu-satunya tempat yang memanggil backend. Lihat `docs/API.md`.
- Hanya route handler di `app/api` yang dinamis.

### Ketahanan

| Lapis | Nilai awal |
| --- | --- |
| Timeout per percobaan | 3 detik baca, 5 detik tulis |
| Retry | 2 kali untuk `GET`, 1 kali untuk `POST` dengan idempotency key yang sama. Hanya untuk error jaringan, 502, 503, 504. Backoff eksponensial dengan jitter |
| Circuit breaker | Terbuka setelah 5 gagal berurutan, coba lagi setelah 30 detik |
| Saat terbuka | Halaman: versi ISR terakhir. Form: `503`, isian tetap ada, tampilkan WhatsApp dan email |

Respons 4xx tidak dihitung sebagai kegagalan. State breaker berada di memori tiap instance, jadi di serverless efeknya terbatas pada instance itu. Itu cukup di sini karena trafik ke backend sudah kecil berkat ISR.

## Environment

Divalidasi Zod di `src/config/env.ts` saat start. Contoh ada di `.env.example`.

| Variabel | Wajib | Isi |
| --- | --- | --- |
| `APP_ENV` | Ya | `local`, `test`, `preview`, atau `production`. Berlaku saat build dan runtime |
| `SITE_URL` | Ya | `https://xynhub.com`. Di lokal dan test `http://localhost:3000`. Wajib `https` bila `APP_ENV=production`. Nilai saat build menentukan HSTS |
| `API_BASE_URL` | Tidak | Kosong berarti mock |
| `API_TOKEN` | Bila `API_BASE_URL` terisi | Token server ke server |
| `ALLOW_MOCK_WRITES` | Tidak | `true` untuk menerima form tanpa backend. Ditolak bila `APP_ENV=production` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Ya | Tertanam saat build |
| `TURNSTILE_SECRET_KEY` | Ya | Secret uji Cloudflare ditolak bila `APP_ENV=production` |
| `UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN` | Bila `CLIENT_IP_SOURCE=vercel` dan `APP_ENV=production` | Di tempat lain, tanpa ini memakai limiter memori |
| `CLIENT_IP_SOURCE` | Ya | `vercel`, `cloudflare`, atau `none`. `none` ditolak di produksi, dan `VERCEL_ENV=production` hanya menerima `vercel` |
| `NEXT_PUBLIC_GA_ID` | Tidak | ID GA4 `G-...`. Tertanam saat build. Kosong berarti analitik mati, tanpa banner |

`APP_ENV` adalah satu-satunya penanda lingkungan. Jangan memakai `NODE_ENV` atau `VERCEL_ENV` untuk aturan produk, karena test berjalan pada build produksi dan `VERCEL_ENV` tidak ada di server sendiri. Satu pengecualian: `env.ts` menolak `VERCEL_ENV=production` dengan `APP_ENV` selain `production`. Penjaga ini hanya bekerja bila System Environment Variables diaktifkan di Vercel. Hanya `production` yang boleh diindeks mesin pencari.

## Deployment

| | Vercel | Server sendiri |
| --- | --- | --- |
| Jalur | Browser → Vercel | Browser → Cloudflare → Tunnel → Caddy → container Next |
| Cloudflare | DNS only dan Turnstile | Proxy, WAF, bot, rate limit, Turnstile |
| Proteksi bot di edge | Vercel Firewall dan BotID | Cloudflare |
| Skala | Otomatis | Tambah replika |
| `CLIENT_IP_SOURCE` | `vercel` | `cloudflare` |

Cloudflare proxy tidak dipasang di depan Vercel. Vercel tidak merekomendasikannya dan Bot Protection miliknya tidak bekerja di balik proxy lain: <https://vercel.com/docs/integrations/external-platforms/cloudflare>.

Rekomendasi: mulai di Vercel. Situs perusahaan bersifat komersial, jadi butuh paket Pro. Hobby hanya untuk pemakaian non-komersial. Image Docker tetap dibuat dan diuji di CI agar pindah tidak menjadi proyek baru.

**Image Docker dibuat per environment.** Halaman statis dan variabel `NEXT_PUBLIC_*` dibuat saat build. Image yang dibuild dalam mode mock lalu dijalankan dengan `API_BASE_URL` asli akan menyajikan data mock sampai revalidasi. Build dan runtime harus memakai `API_BASE_URL` yang sama. Token masuk lewat BuildKit secret, bukan `ARG`.

**Ketersediaan.** Dua replika pada satu server menahan crash proses dan memungkinkan deploy bergilir, tetapi tidak menahan matinya server. High availability sungguhan butuh minimal dua server, masing-masing dengan `cloudflared` pada tunnel yang sama. Cache ISR ada di memori tiap replika (`experimental.isrFlushToDisk: false`, karena filesystem read-only), sehingga isi antar replika bisa berbeda paling lama satu jam. Tambahkan cache handler Redis bila nanti memakai revalidasi on-demand.

## Anggaran performa

| Ukuran | Target |
| --- | --- |
| LCP | < 2.5 detik, Lighthouse mobile |
| CLS | < 0.1 |
| INP | < 200 ms, data lapangan |
| Lighthouse | Performance ≥ 90, Accessibility ≥ 95, SEO ≥ 95 |
| JS awal tiap halaman | ≤ 200 KB gzip |

Angka JS adalah target awal. Ukur pada akhir P1 dan P5, lalu catat perubahan di `docs/DECISIONS.md`.

## Testing

| Jenis | Yang diuji |
| --- | --- |
| Unit (Vitest) | Guard, `apiFetch`, mock handler, env |
| Kontrak (Vitest) | Semua fixture lolos Zod, kedua locale punya slug yang sama, key `messages` identik |
| E2E (Playwright) | Navigasi, bahasa, tema, form sukses dan gagal, reduced motion |
| Aksesibilitas | axe di setiap halaman, light dan dark |
| Performa | Lighthouse CI pada beranda, satu detail, dan kontak |

Tidak menguji komponen shadcn atau snapshot markup.
