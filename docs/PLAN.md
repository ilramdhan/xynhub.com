# Rencana

Kerjakan menurut wave di bawah, satu wave satu sesi. Cara menjalankannya ada di `docs/WORKFLOW.md`.

Tanda task: **selesai** sudah masuk `main`, **langsung** dikerjakan orchestrator, **berat** memakai model sesi, **keamanan** mendapat review khusus, **fable** dikerjakan sub-agent Fable, **review fable** diperiksa sub-agent Fable. Parameter persisnya ada di WORKFLOW. Task tanpa tanda dikerjakan sub-agent `sonnet`.

| Fase | Hasil | Bergantung pada |
| --- | --- | --- |
| P0 | Repo bisa dibuild, dites, dan dijaga CI | - |
| P1 | Token, komponen dasar, header dan footer, dua bahasa | P0 |
| P2 | Kontrak, mock, dan seluruh konten | P0 |
| P3 | Semua halaman lengkap tanpa animasi besar | P1, P2 |
| P4 | Form dan seluruh proteksinya | P2. P4-3 juga butuh P3-4 dan P3-6 |
| P5 | Motion dan hero 3D | P1 dan halaman yang dianimasikan |
| P6 | Header keamanan, Docker, CD, analitik | P4 |
| P7 | QA menyeluruh dan rilis | P5, P6 |
| P8 | Paket serah terima untuk sesi backend | P4 |

Animasi sebuah halaman sengaja dikerjakan setelah halaman itu selesai. Dengan begitu konten terbukti utuh tanpa gerak, dan biaya performa animasi bisa diukur.

## Wave dan prioritas

Fase mengelompokkan isi, wave menentukan urutan kerja. Satu wave satu sesi. Task dalam satu wave berjalan paralel, kecuali dihubungkan dengan →. Wave berikutnya dimulai setelah wave sebelumnya masuk `main`.

| Wave | Task | Prioritas | Berhenti untuk user |
| --- | --- | --- | --- |
| W1 | P0-1 → P0-2 → P0-3 → P0-4 | Kritis | Izin mengubah pengaturan GitHub |
| W2 | P1-1, P1-2, P2-1 | Kritis | - |
| W3 | P1-3, P2-2, P4-1 | Kritis | Setujui isi layanan dan diagram |
| W4 | P1-4 → P2-3, bersamaan dengan P4-2 | Kritis | - |
| W5 | P3-0, P8-1 | P3-0 kritis, P8-1 rendah | Pilih arah visual |
| W6 | P3-1, P5-1 | P3-1 kritis, P5-1 sedang | Nilai beranda |
| W7 | P3-2, P3-3, P3-6 | Tinggi | - |
| W8 | P3-4, P3-5, P5-3 | Tinggi | - |
| W9 | P4-3, P5-2, P6-2 | P4-3 kritis, lainnya sedang | - |
| W10 | P5-4, P6-1 | P6-1 kritis, P5-4 sedang | - |
| W11 | P3-7, P6-4 | P3-7 tinggi, P6-4 rendah | ID GA4, boleh menyusul |
| W12 | P6-3 | Kritis | Akses Vercel, Cloudflare, Upstash, Turnstile |
| W13 | P7-1 → P7-2 → P7-3 | Kritis | Logo, izin nama klien, izin rilis |

P6-5 di luar wave, hanya bila jalur server dipilih. Bila waktu terbatas, tunda yang rendah dulu, lalu yang sedang. Task kritis tidak boleh dilewati.

File bersama punya satu pemilik per wave:

| File | Aturan |
| --- | --- |
| `package.json`, `pnpm-lock.yaml` | Hanya orchestrator, sebelum dispatch. Pasang semua dependency dan script satu wave sekaligus |
| `docs/*` | Hanya orchestrator, kecuali dokumen yang memang hasil task |
| `src/app/[locale]/layout.tsx` | W2 milik P1-2. Font dari P1-1 dipasang orchestrator setelah merge |
| `messages/*.json` | W4 berurutan. Mulai W7, tiap task hanya mengubah namespace halamannya |
| `next.config.ts` | W2 P1-2, W9 P6-2, W10 P6-1, W11 P6-4 |
| `.github/workflows/ci.yml` | W2 P2-1, W9 P6-2, W13 P7-2 |
| `src/app/[locale]/dev/**` | W3 P1-3, W6 P5-1 (`dev/motion`, penjaga `APP_ENV` yang sama), W7 P3-6 |

---

## P0. Fondasi repo

### P0-1. Aplikasi Next.js kosong · langsung · selesai

- **Baca:** ARCHITECTURE (stack, struktur)
- **File:** `package.json`, `pnpm-lock.yaml`, `tsconfig.json`, `next.config.ts`, `postcss.config.mjs`, `.nvmrc`, `.gitignore`, `.env.example` (termasuk `APP_ENV`), `src/app/*`, hapus `src/index.ts`
- **Langkah:**
  1. `package.json`, `tsconfig.json`, dan `src/index.ts` yang ada hanyalah template IDE. Ganti isinya. `create-next-app` menolak folder berisi, jadi tulis file secara manual.
  2. Pasang versi persis dari tabel stack yang dibutuhkan fase ini saja: next, react, react-dom, typescript, tailwindcss, @tailwindcss/postcss, dan tipe terkait. Isi `packageManager` dan `engines`.
  3. TypeScript `strict`, `noUncheckedIndexedAccess`, alias `@/*`. Script `typecheck` berisi `next typegen && tsc --noEmit`, agar lulus di mesin bersih sebelum build.
  4. `output: 'standalone'`, `poweredByHeader: false`, `reactStrictMode: true`.
  5. `.gitignore`: tambah `.next/`, `.env*` kecuali `.env.example`, `playwright-report/`, `test-results/`, `coverage/`, `.design/`, `.DS_Store`, `.idea/`. Pertahankan `/tmp-dir`.
  6. Isi bagian "Menjalankan lokal" di README.
- **Selesai jika:** halaman sementara tampil dan TypeScript lulus.
- **Verifikasi:** hapus `.next` dan `next-env.d.ts`, jalankan `pnpm install --frozen-lockfile && pnpm typecheck && pnpm build`, lalu `git check-ignore tmp-dir .env.local`

### P0-2. Lint, format, dan test · langsung · selesai

- **File:** `eslint.config.mjs`, `.prettierrc`, `vitest.config.ts`, `playwright.config.ts`, `e2e/smoke.spec.ts`, `package.json`
- **Langkah:**
  1. ESLint 9 flat config dengan `eslint-config-next` (core-web-vitals dan typescript). Prettier dengan plugin Tailwind. Keduanya mengabaikan `.claude/`, `.design/`, dan `tmp-dir/`.
  2. Tambah `no-restricted-imports`: `src/components` dilarang mengimpor `@/server/*`, dan `three` hanya boleh di `src/components/synapse`.
  3. Vitest lingkungan `node`, alias `@/*`, dan alias `server-only` ke modul kosong agar kode server bisa diuji. `include` hanya `src/**/*.test.ts`, supaya tidak mengambil test Playwright. Pakai `--passWithNoTests` sementara, dan hapus pada P1-1.
  4. Playwright memakai hasil build dengan `APP_ENV=test`, proyek Chromium desktop dan mobile, WebKit mobile.
  5. Script: `dev`, `build`, `start`, `lint`, `format`, `typecheck`, `test`, `check`, `e2e`.
- **Selesai jika:** `pnpm check` menjalankan lint, cek format, typecheck, dan test.
- **Verifikasi:** `pnpm check && pnpm build && pnpm e2e`. Tambahkan import terlarang sementara dan pastikan lint gagal.

### P0-3. CI dasar · berat, keamanan · selesai

- **Baca:** CICD (workflow, job, aturan keamanan, dependency) · **Skill:** `github-actions-hardening`
- **File:** `.github/workflows/ci.yml`, `.github/dependabot.yml`, `.github/pull_request_template.md`, `pnpm-workspace.yaml`
- **Langkah:**
  1. Buat job `quality`, `build-e2e`, `security`, dan `ci-ok` sesuai tabel di CICD. Pemeriksaan `api:*` ditambahkan pada P2-1.
  2. Cari SHA setiap action dari tag resminya saat mengerjakan. Jangan menulis SHA dari ingatan.
  3. Isi daftar paket yang boleh menjalankan script install dan `minimumReleaseAge: 1440`. Cek nama opsinya di dokumentasi pnpm 12.
  4. Dependabot dengan batas versi di CICD. Pastikan ia mendukung lockfile pnpm yang dipakai.
  5. Template pull request: task, hasil verifikasi, screenshot, dampak keamanan.
- **Selesai jika:** semua aturan keamanan workflow terpenuhi dan pull request tidak butuh secret.
- **Verifikasi:** `actionlint` dan `zizmor` lulus lokal (pasang dengan `brew install actionlint zizmor gitleaks`), dan setiap perintah di workflow lulus lokal. Setelah user mengizinkan push, buat satu pull request yang sengaja gagal dan pastikan `ci-ok` merah.

### P0-4. Pengaturan GitHub · langsung · selesai

- **Butuh user:** izin mengubah pengaturan · **Baca:** CICD (gerbang rilis)
- **File:** `docs/STATE.md`
- **Langkah:** repo `ilramdhan/xynhub.com` publik dan sudah menjadi `origin`. Dengan izin eksplisit, merge W1, lalu atur squash merge saja, hapus branch otomatis, izin token default read-only, secret scanning bila tersedia, dan ruleset `main` yang mewajibkan `ci-ok` bila paketnya mendukung.
- **Selesai jika:** push langsung ke `main` ditolak, atau keterbatasannya tercatat di STATE.
- **Verifikasi:** `gh api` membaca kembali setiap pengaturan. Mulai W2, semua perubahan masuk lewat pull request.

---

## P1. Design system dan shell

### P1-1. Token dan font · berat · selesai

- **Baca:** DESIGN (warna, tipografi, layout) · **Skill:** `tailwind-4-docs`, `emil-design-eng`
- **File:** `src/app/globals.css`, `src/app/fonts.ts`
- **Langkah:**
  1. Tulis semua token warna light dan dark, petakan ke variabel shadcn sesuai tabel di DESIGN, lalu ke `@theme inline`.
  2. Token radius, durasi, easing, container, dan jarak section.
  3. Utility tipografi `text-display`, `text-heading`, `text-title`, `text-lead`.
  4. DM Sans dan Space Mono lewat `next/font/google` dengan `display: swap`. Syne dilepas di W5 (D-30).
  5. Tata seleksi teks, caret, focus ring, garis bawah, dan `color-scheme`.
  6. Blok `prefers-reduced-motion` global untuk transisi CSS.
- **Selesai jika:** setiap token di DESIGN ada tepat sekali di CSS.
- **Verifikasi:** `pnpm check && pnpm build`. Test kecil menghitung kontras semua pasangan di DESIGN dari nilai di `globals.css`. Hapus `--passWithNoTests`.

### P1-2. Internasionalisasi · langsung · selesai

- **Baca:** CONTENT (peta halaman), dokumentasi next-intl untuk Next 16
- **File:** `src/proxy.ts`, `src/i18n/{routing,request,navigation}.ts`, `src/app/[locale]/layout.tsx`, `messages/*.json`, `next.config.ts`
- **Langkah:** locale `id` dan `en`, default `id`, prefiks selalu. `<html lang>` sesuai locale. Matcher proxy melewati `/api`, `/_next`, dan file statis. Locale dari `next/root-params` (D-26). Tipe key dari `messages/id.json`.
- **Selesai jika:** `/` mengarah ke `/id` atau `/en`, dan kedua halaman dirender statis.
- **Verifikasi:** output `pnpm build` menandai route locale sebagai statis. E2E redirect dan atribut `lang`.

### P1-3. Komponen shadcn · berat · selesai

- **Bergantung:** P1-1 · **Skill:** `shadcn`, `emil-design-eng`, `vercel-composition-patterns`
- **File:** `components.json`, `src/components/ui/*`, `src/lib/utils.ts`
- **Langkah:**
  1. Inisialisasi shadcn dengan primitif Radix, tanpa menimpa token P1-1.
  2. Tambah hanya: button, card, accordion, sheet, dropdown-menu, navigation-menu, input, textarea, select, checkbox, field, skeleton, sonner.
  3. Sesuaikan radius, tinggi, dan varian dengan tabel komponen DESIGN. Hapus varian yang tidak dipakai.
  4. Halaman `/[locale]/dev/ui` menampilkan semua komponen dan state-nya. Halaman ini hanya tampil bila `APP_ENV` bernilai `local`, `test`, atau `preview`. Nilai lain atau kosong menghasilkan `notFound()`.
- **Selesai jika:** semua state terlihat benar di kedua tema.
- **Verifikasi:** `pnpm check`, axe pada `/id/dev/ui`, screenshot light dan dark.

### P1-4. Shell halaman · berat · selesai

- **Bergantung:** P1-2, P1-3 · **Skill:** `frontend-design`, `apple-design`
- **File:** `src/components/layout/*`, `src/components/sections/{page-header,cta-band}.tsx`, `src/config/site.ts`
- **Langkah:**
  1. `Container`, `Section` dengan tone `default` dan `surface`, `PageHeader`, `CtaBand`.
  2. Header sticky 64px: wordmark, Layanan, Portofolio, Tentang, Insight, bahasa, tema, CTA. Menu mobile memakai Sheet.
  3. Ganti bahasa mempertahankan halaman yang sedang dibuka.
  4. Footer: navigasi, email, WhatsApp, lokasi, dokumen hukum. Tanpa media sosial sampai U3 dijawab.
  5. Skip link sebagai elemen fokus pertama.
  6. `not-found.tsx`, `error.tsx`, `global-error.tsx` dalam dua bahasa.
- **Selesai jika:** seluruh shell bisa dipakai hanya dengan keyboard dan tidak bergeser saat tema dimuat.
- **Verifikasi:** e2e menu mobile, bahasa, tema, dan skip link. Pemeriksaan UI di WORKFLOW. Catat ukuran JS awal.

---

## P2. Kontrak, mock, dan konten

P2-1 lebih dulu. P2-3 menunggu P1-4 karena keduanya mengubah `messages/`.

### P2-1. Generator dan klien API · berat, keamanan · selesai

- **Baca:** API, `openapi.yaml`, ARCHITECTURE (ketahanan, environment)
- **File:** `openapi-ts.config.ts`, `src/server/api/*`, `src/server/mock/handler.ts`, `src/config/env.ts`, `.env.example`
- **Langkah:**
  1. Script `api:lint` (Redocly) dan `api:gen`. Hasil generate di-commit. Tambahkan pemeriksaan sinkron ke job `quality`.
  2. `env.ts` memvalidasi env. Aturan silang: `API_TOKEN` wajib bila `API_BASE_URL` ada, `ALLOW_MOCK_WRITES` dan secret uji Turnstile ditolak bila `APP_ENV=production`, dan `VERCEL_ENV=production` mewajibkan `APP_ENV=production`.
  3. `apiFetch` membuat `Request`, memilih `handleMock` atau `fetch`, memvalidasi hasil dengan Zod, dan memetakan error ke satu kelas `ApiError`.
  4. Kebijakan cockatiel hanya pada jalur jaringan. 4xx tidak membuka breaker.
  5. `handleMock` melayani semua operasi: locale, pagination cursor, filter, 404, 422, idempotency tanpa membandingkan `consentedAt`, dan aturan `ALLOW_MOCK_WRITES`.
  6. `content.ts` berisi fungsi `getServices`, `getCaseStudy`, dan seterusnya.
- **Selesai jika:** mengisi `API_BASE_URL` memindahkan sumber data tanpa perubahan kode lain.
- **Verifikasi:** test untuk timeout, retry, breaker terbuka lalu pulih, respons tidak sesuai skema, dan setiap status mock. Jalankan satu test yang sama terhadap mock dan terhadap server HTTP lokal.

### P2-2. Fixture konten · berat · selesai

- **Baca:** CONTENT seluruhnya, sumber brand `03`, `04`, `09`, `11/faq`, `12/blog-starter-content`
- **File:** `src/server/mock/fixtures/{services,case-studies,articles,faqs,products}.{id,en}.json`
- **Skill:** `design-taste-frontend` (hanya `copy-tells.md`)
- **Langkah:** pindahkan konten sesuai skema dan tabel field di CONTENT, terapkan batas klaim, lalu tulis terjemahan yang belum ada. `cover` diisi `null` sampai U8 dijawab.
- **Selesai jika:** 6 layanan, 6 studi kasus, 3 artikel, seluruh FAQ yang lolos batas klaim, dan seluruh sub-brand tersedia dalam dua bahasa.
- **Verifikasi:** test kontrak pada semua fixture, slug sama di kedua bahasa, dan pencarian kata terlarang (`24/7`, `99.9`, nama badan usaha klien, `many of our clients`). Orchestrator membaca seluruh teks ID, lalu menunjukkan isi layanan dan diagram ke user untuk disetujui. P3-0 menunggu persetujuan itu.

### P2-3. Copy halaman dan dokumen hukum · selesai

- **Baca:** CONTENT, sumber `01`, `02`, `03`, `06`
- **File:** `messages/{id,en}.json`, `content/legal/*`
- **Skill:** `design-taste-frontend` (hanya `copy.md` dan `copy-tells.md`)
- **Langkah:** namespace per halaman, ditambah `common`, `forms`, `errors`, `meta`. Semua `code` error di API punya terjemahan. Dokumen hukum disalin tanpa perubahan makna, dengan tanggal efektif ditandai belum ada.
- **Selesai jika:** semua halaman di peta punya judul, deskripsi meta, dan copy section.
- **Verifikasi:** test kesamaan key ID dan EN, serta tidak ada nilai kosong.

---

## P3. Halaman

P3-0 dan P3-1 lebih dulu karena menetapkan pola visual. Setelah disetujui user, sisanya mengikuti wave. Komponen bersama baru dibuat oleh orchestrator, bukan oleh dua sub-agent sekaligus.

Kriteria bersama: statis, `generateMetadata` lengkap, breadcrumb pada halaman detail, dan lolos pemeriksaan UI dan gerbang anti-slop di WORKFLOW, serta axe tanpa pelanggaran serius.

### P3-0. Arah visual beranda · fable · selesai

- **Baca:** PRODUCT, DESIGN, CONTENT, WORKFLOW (jalur desain UI, tahap 1 dan 2)
- **File:** `.design/p3-0/{a,b,c}.html`, tidak ikut dirilis dan di-gitignore
- **Langkah:**
  1. Orchestrator menulis rencana singkat memakai `frontend-design`, `impeccable` (shape), dan `ui-ux-pro-max`, lalu mengkritiknya: bagian mana yang akan muncul juga di situs software house lain? Ganti bagian itu.
  2. Implementer Fable memuat `bencium-innovative-ux-designer`, `design-taste-frontend`, dan `awesome-design-md`, lalu membuat tiga prototipe HTML. Prosedur bertanya dan jumlah varian di skill itu diganti oleh task ini. Prototipe mencakup untuk hero, layanan, dan studi kasus, memakai token, copy, dan data asli. Ketiganya memakai motif celah sinaps, dengan komposisi yang benar-benar berbeda, bukan variasi warna.
  3. Dua reviewer terpisah dengan model sesi menilai ketiganya memakai `impeccable` critique dan gerbang anti-slop.
  4. Tunjukkan screenshot 1440 dan 390 ke user beserta rekomendasi.
- **Selesai jika:** user memilih satu arah. Keputusannya ditulis di `DESIGN.md` dan DECISIONS.
- **Verifikasi:** persetujuan user. P3-1 tidak dimulai sebelum itu.

### P3-1. Beranda · berat

- **Bergantung:** P3-0
- **Baca:** DESIGN, CONTENT (urutan beranda) · **Skill:** `frontend-design`, `emil-design-eng`, `vercel-composition-patterns`
- **File:** `src/app/[locale]/page.tsx`, `src/components/sections/*`, `src/components/synapse/poster.tsx`
- **Langkah:** bangun delapan section dalam keadaan diam sesuai "Komposisi beranda" di DESIGN. Prototipenya `.design/p3-0/a.html`, hanya ada di checkout utama. Hero memakai poster SVG dua chevron yang nanti menjadi fallback 3D. Studi kasus memakai scroll-snap native dengan tombol. Cara kerja berupa daftar biasa. `SystemDiagram` dibuat dari data `diagram`, bukan screenshot palsu.
- **Selesai jika:** halaman lengkap dan layak rilis tanpa animasi apa pun.
- **Verifikasi:** pemeriksaan UI dan gerbang anti-slop, Lighthouse mobile ≥ 90. **Berhenti dan minta user menilai sebelum P3-2.**

### P3-2. Layanan

- **Skill:** `frontend-design`, `emil-design-eng`, `shadcn`
- **File:** `src/app/[locale]/services/**`
- **Langkah:** indeks dengan enam layanan dan empat model kerja sama. Detail berisi penjelasan, kegiatan, teknologi, studi kasus, dan FAQ terkait. CTA membawa layanan lewat `/contact?service=<slug>`.
- **Selesai jika:** 12 halaman detail ter-generate dan slug salah menghasilkan 404.
- **Verifikasi:** e2e navigasi indeks ke detail ke kontak

### P3-3. Studi kasus

- **Skill:** `frontend-design`, `emil-design-eng`, `vercel-composition-patterns`
- **File:** `src/app/[locale]/work/**`
- **Langkah:** indeks dengan filter industri di client yang tersimpan di URL. Detail berisi peran, masalah, solusi, fitur, stack, dampak, dan proyek berikutnya.
- **Selesai jika:** filter bekerja dengan keyboard, jumlah hasil diumumkan ke pembaca layar, dan tanpa JavaScript semua proyek tampil.
- **Verifikasi:** e2e filter, muat ulang dengan filter, 404

### P3-4. Tentang dan Ekosistem

- **Skill:** `frontend-design`, `emil-design-eng`, `apple-design`
- **File:** `src/app/[locale]/about/**`, `src/app/[locale]/ecosystem/**`
- **Langkah:** Tentang berisi cerita, arti nama dengan diagram sinaps, visi, misi, nilai, dan founder tanpa foto stok. Ekosistem membedakan jelas yang aktif, direncanakan, dan masa depan. Tempat form waitlist disiapkan.
- **Selesai jika:** tidak ada produk terencana yang terbaca seolah sudah tersedia.
- **Verifikasi:** pemeriksaan UI dan batas klaim

### P3-5. Insight, FAQ, dan legal

- **Skill:** `frontend-design`, `emil-design-eng`, `shadcn`
- **File:** `src/app/[locale]/{insights,faq,legal}/**`, `src/components/sections/prose.tsx`
- **Langkah:** render Markdown dengan `react-markdown` dan `remark-gfm`, tanpa HTML mentah dan heading mulai dari H2. Artikel punya daftar isi. FAQ memakai Accordion per kategori dengan link anchor. Halaman legal `noindex` sampai U4 selesai.
- **Selesai jika:** tabel dan kode dalam artikel tidak melebar di 390px.
- **Verifikasi:** test bahwa `<script>` dan `javascript:` dalam Markdown tidak aktif

### P3-6. Kontak

- **Baca:** API (`LeadInput`), CONTENT · **Skill:** `frontend-design`, `emil-design-eng`, `shadcn`
- **File:** `src/app/[locale]/contact/**`, `src/components/forms/lead-form.tsx`
- **Langkah:** tampilan form dengan seluruh state, belum mengirim. Wajib: nama, email, layanan, pesan, persetujuan. Opsional: perusahaan, telepon, anggaran. Parameter `service` dibaca di client. WhatsApp dan email selalu terlihat.
- **Selesai jika:** label, bantuan, error, loading, sukses, dan gagal terlihat di `/dev/ui`.
- **Verifikasi:** keyboard penuh, `autocomplete` dan `inputmode` benar

### P3-7. SEO · langsung

- **Bergantung:** P3-1 sampai P3-6 · **Skill:** `schema`
- **File:** `src/app/sitemap.ts`, `src/app/robots.ts`, `src/app/[locale]/opengraph-image.tsx`, `src/lib/json-ld.ts`, `src/app/manifest.ts`
- **Langkah:** canonical dan hreflang dengan `x-default`. JSON-LD `Organization`, `Service`, `Article`, `BreadcrumbList`, dengan karakter `<` di-escape. Tanpa rating atau review. Hanya `APP_ENV=production` yang boleh diindeks, dan halaman dev tidak pernah.
- **Selesai jika:** setiap URL di sitemap menjawab 200 dan punya pasangan bahasa.
- **Verifikasi:** e2e yang menelusuri sitemap dan semua link internal

---

## P4. Form dan proteksi

### P4-1. Guard · berat, keamanan · selesai

- **Baca:** SECURITY seluruhnya, API (endpoint publik)
- **File:** `src/server/guard/*` beserta test
- **Langkah:** satu fungsi per pemeriksaan: `readJson` dengan batas ukuran saat streaming, `assertSameOrigin`, `getClientIp`, `limit` dengan Upstash dan cadangan memori, `verifyTurnstile`. Satu fungsi `problem()` untuk respons error.
- **Selesai jika:** perilaku saat Upstash dan Turnstile mati sesuai tabel di SECURITY.
- **Verifikasi:** test tiap jalur gagal, termasuk body tanpa `Content-Length`, `Origin` kosong, header IP palsu, `hostname` dan `action` yang salah, Upstash `reason: "timeout"`, serta jawaban secret uji saat produksi

### P4-2. Endpoint · berat, keamanan, review fable · selesai

- **Bergantung:** P4-1. Review Fable mencakup P4-1 dan P4-2 sekaligus
- **File:** `src/app/api/{leads,waitlist,health}/route.ts`, `src/server/api/leads.ts`
- **Langkah:** jalankan guard sesuai urutan di SECURITY. Ubah `consent` menjadi `consentedAt`. Teruskan `Idempotency-Key`. Log terstruktur tanpa data pribadi. `Cache-Control: no-store`.
- **Selesai jika:** semua status di API terpenuhi.
- **Verifikasi:** test integrasi per status, kirim ulang dengan key sama menghasilkan `Receipt` yang sama, test bahwa log tidak memuat email atau pesan, dan `curl` langsung ke hasil build

### P4-3. Form di client

- **Bergantung:** P4-2, P3-4, P3-6 · **Skill:** `emil-design-eng`, `shadcn`, `vercel-react-best-practices`
- **File:** `src/components/forms/*`
- **Langkah:**
  1. Validasi saat blur dan submit. Fokus pindah ke field pertama yang salah.
  2. Skema form dibuat di `src/lib/lead-schema.ts` agar aman dipakai client dan server. Test memastikan hasilnya diterima `LeadInput` dari kontrak.
  3. Turnstile dimuat saat form mendekati layar. Reset setelah gagal.
  4. Satu idempotency key per isian. Klik ganda hanya mengirim sekali.
  5. Tiap `code` error punya pesan. Isian tidak hilang saat gagal. `503` menampilkan WhatsApp dengan pesan terisi.
  6. Form waitlist memakai pola yang sama.
- **Selesai jika:** pengunjung selalu tahu apakah pesannya terkirim.
- **Verifikasi:** e2e sukses, validasi, 429, 503, offline, dan klik ganda, memakai test key Turnstile

---

## P5. Motion dan 3D

Semua task mengikuti bagian Gerak di DESIGN dan tahap 4 di WORKFLOW. Setelah tiap task, reviewer terpisah menilai dengan `review-animations`. Animasi yang tidak bisa dijelaskan alasannya dihapus.

### P5-1. Fondasi motion · berat

- **Skill:** `animate`, `gsap-core`, `gsap-scrolltrigger`
- **File:** `src/components/motion/*`
- **Langkah:** pendaftaran plugin sekali, konstanta token durasi dan easing, `SplitHeading`, `DrawLines`, `StackedCards`, `ScrollProgress`, `Magnetic`. Refresh ScrollTrigger setelah font dimuat.
- **Selesai jika:** tiap pembungkus menerima children dari Server Component dan tidak mengubah layout.
- **Verifikasi:** e2e dengan JavaScript mati dan reduced motion memastikan semua teks terlihat. CLS tetap di bawah 0.1.

### P5-2. Gerak beranda · berat

- **Bergantung:** P5-1 · **Skill:** `animate`, `choreograph`, `gsap-scrolltrigger`
- **File:** `src/components/sections/{hero,process}.tsx`
- **Langkah:** judul hero per baris. "Cara kerja" memakai CSS sticky ≥1024px, ScrollTrigger hanya menandai langkah aktif. Section lain tetap diam.
- **Selesai jika:** fokus keyboard selalu terlihat di area sticky, dan mengubah ukuran jendela tidak merusak posisi.
- **Verifikasi:** e2e keyboard, resize 1440 ke 390 dan kembali, pindah bahasa di tengah section

### P5-3. Hero 3D sinaps · fable

- **Skill:** `threejs-react-three-fiber`, `threejs-fundamentals`
- **File:** `src/components/synapse/*`
- **Langkah:**
  1. Ukur dulu chunk three dan R3F dengan satu objek kosong. Bila melewati anggaran, pakai three langsung tanpa R3F dan catat di DECISIONS.
  2. Pembungkus client yang memutuskan memuat 3D atau tetap di poster, sesuai kondisi di DESIGN.
  3. Bentuk, posisi, dan warna chevron serasi dengan poster agar pergantian tidak terlihat meloncat.
  4. Progres scroll dibaca lewat ref, bukan state.
  5. Berhenti di luar viewport dan saat tab tersembunyi. DPR turun bila frame lambat.
  6. Tangani context hilang dengan kembali ke poster. Warna mengikuti tema.
- **Selesai jika:** LCP beranda tidak naik lebih dari 100 ms dari hasil P3-1, dan batas chunk terpenuhi.
- **Verifikasi:** e2e dengan WebGL mati dan reduced motion, pindah halaman 10 kali tanpa context tersisa, rekaman performa dengan CPU throttling 4x

### P5-4. Transisi dan gerak halaman lain

- **Skill:** `vercel-react-view-transitions`, `choreograph`
- **File:** `src/app/[locale]/layout.tsx`, halaman work, about, ecosystem, insights
- **Langkah:** `<ViewTransition>` untuk crossfade dan kartu ke detail. Kartu bertumpuk di Ekosistem, garis diagram di Tentang dan detail studi kasus, progres di artikel.
- **Selesai jika:** selain beranda, setiap halaman paling banyak satu momen dan navigasi tetap normal di browser tanpa dukungan.
- **Verifikasi:** e2e di Chromium dan WebKit, tombol kembali mempertahankan posisi scroll

---

## P6. Hardening dan deployment

### P6-1. Header dan CSP · keamanan

- **Baca:** SECURITY (header) · **File:** `next.config.ts`, `e2e/security.spec.ts`
- **Langkah:** pasang seluruh header. Mulai dari `Report-Only`, telusuri semua halaman, lalu aktifkan penuh.
- **Selesai jika:** Turnstile, 3D, tema, dan font bekerja tanpa pelanggaran CSP.
- **Verifikasi:** e2e gagal bila ada pelanggaran CSP di console

### P6-2. Docker · keamanan

- **Baca:** ARCHITECTURE (deployment), SECURITY (container) · **Skill:** `multi-stage-dockerfile`
- **File:** `Dockerfile`, `.dockerignore`, `deploy/compose.yaml`, `deploy/Caddyfile`, `.github/workflows/ci.yml`
- **Langkah:**
  1. Multi-stage dari output standalone, Node 24, non-root, healthcheck ke `/api/health`. Pastikan `public` dan `.next/static` ikut disalin.
  2. `.dockerignore` mengecualikan `tmp-dir`, `.claude`, `.design`, `.env*`, `.git`, dan `docs`.
  3. Compose: dua replika Next bernama `web-a` dan `web-b`, Caddy dengan health check dan batas body, `cloudflared`. Tidak ada port yang dipublikasikan pada mode produksi.
  4. Filesystem read-only dengan volume sementara untuk `.next/cache` dan `experimental.isrFlushToDisk: false`. Buktikan revalidasi berjalan tanpa error tulis. Penghentian menunggu request selesai.
  5. Tambah job `docker` di CI sesuai CICD.
- **Selesai jika:** mematikan satu replika tidak menyebabkan request gagal.
- **Verifikasi:** `docker compose up`, e2e terhadap container, `docker exec` memastikan user bukan root, dan tidak ada secret di `docker history`

### P6-3. Vercel, Cloudflare, dan CD · langsung, keamanan

- **Butuh user:** U5 · **Baca:** CICD (Vercel, gerbang rilis), SECURITY
- **File:** `docs/DEPLOYMENT.md`, `.github/workflows/{smoke,scheduled}.yml`
- **Langkah:**
  1. Runbook dua jalur: env per environment termasuk `APP_ENV` dan Corepack, DNS, firewall, rate limit, widget Turnstile, rollback, dan rotasi secret.
  2. Hubungkan integrasi Git Vercel dan wajibkan `ci-ok` di Deployment Checks. Perubahan di dashboard dilakukan user atau setelah izin eksplisit.
  3. `smoke.yml` memakai `repository_dispatch` dan checkout `main`, sesuai CICD. Validasi host URL sebelum bypass secret dikirim.
  4. `scheduled.yml` untuk audit mingguan. Pasang pemantau uptime.
- **Selesai jika:** commit dengan `ci-ok` merah tidak pernah mendapat domain produksi, dan rollback pernah dicoba.
- **Verifikasi:** uji keduanya di proyek Vercel sebelum domain asli dipasang. E2e smoke dan checklist rilis SECURITY terhadap URL preview.

### P6-4. Persetujuan dan analitik

- **Butuh user:** U9 · **Skill:** `emil-design-eng`, `shadcn` · **File:** `src/components/layout/consent-*.tsx`, `next.config.ts`
- **Langkah:** banner dengan tombol terima dan tolak yang setara. GA4 dimuat hanya setelah diterima. Link di footer untuk mengubah pilihan. Event: kirim lead, klik WhatsApp, gabung waitlist, tanpa data pribadi.
- **Selesai jika:** tidak ada request ke Google sebelum persetujuan, dan tidak ada banner bila ID kosong.
- **Verifikasi:** e2e memeriksa request jaringan sebelum dan sesudah pilihan

### P6-5. CD ke server sendiri · keamanan

- **Bergantung:** P6-2. Kerjakan hanya bila user memilih jalur server
- **Baca:** CICD (server sendiri) · **File:** `.github/workflows/release-image.yml`, `deploy/deploy.sh`
- **Langkah:** build, scan, dan push ke GHCR. Script deploy bergilir dengan validasi digest, pemeriksaan sehat, dan rollback.
- **Selesai jika:** deploy dan rollback berjalan tanpa request gagal.
- **Verifikasi:** `shellcheck`, lalu deploy image yang sengaja tidak sehat di mesin uji sambil mengirim request terus-menerus

---

## P7. QA dan rilis

### P7-1. Audit · berat, review fable

- **Langkah:** tiga reviewer terpisah untuk (a) UI, konsistensi terhadap DESIGN, dan gerbang anti-slop seluruh halaman dengan `impeccable`, `web-design-guidelines`, dan `review-animations`, (b) aksesibilitas WCAG 2.2 AA dengan `accessibility`, (c) keamanan dengan `security-review` dan `supply-chain-risk-auditor`. Reviewer (a) dan (c) memakai Fable, (b) memakai model sesi. Orchestrator menggabungkan dan membuktikan tiap temuan.
- **Selesai jika:** tidak ada temuan berat yang terbuka.
- **Verifikasi:** `pnpm check && pnpm build && pnpm e2e`

### P7-2. Performa dan perangkat · berat

- **File:** `lighthouserc.json`, CI
- **Langkah:** Tambah job `lighthouse` di CI dengan anggaran dari ARCHITECTURE. Uji di iPhone dan Android sungguhan bersama user.
- **Selesai jika:** semua anggaran terpenuhi atau penyimpangannya tercatat di DECISIONS.
- **Verifikasi:** tiga kali run, pakai nilai median

### P7-3. Konten akhir dan rilis · langsung

- **Butuh user:** U1, U2, U3, U4, U6, U7, U8
- **Langkah:** ganti wordmark, placeholder, dan tanggal artikel, baca seluruh copy dalam dua bahasa, selesaikan checklist rilis SECURITY, lalu rilis setelah izin eksplisit. Daftarkan sitemap ke Search Console.
- **Selesai jika:** user menyetujui di preview dan smoke test produksi lulus.
- **Verifikasi:** e2e smoke terhadap `https://xynhub.com`

---

## P8. Serah terima backend

### P8-1. Paket backend · berat · selesai

- **File:** `docs/BACKEND_HANDOFF.md`, `src/server/api/contract.test.ts`
- **Langkah:**
  1. Suite kontrak bisa diarahkan ke URL mana pun lewat `CONTRACT_BASE_URL`.
  2. Dokumen berisi model data, index, idempotency (abaikan `consentedAt`), retensi data (lead tanpa kontrak 1 tahun sesuai Privacy Policy), penghapusan atas permintaan, notifikasi email, autentikasi token, dan urutan pindah dari mock.
  3. Fixture disiapkan sebagai data awal.
  4. Pilihan Laravel atau Go diserahkan ke sesi backend, dengan perbandingan singkat.
- **Selesai jika:** sesi baru bisa membangun backend tanpa membaca kode frontend.
- **Verifikasi:** suite kontrak lulus terhadap mock. Sub-agent baru yang hanya membaca dokumen itu dan `openapi.yaml` diminta menyebutkan informasi yang masih kurang.
