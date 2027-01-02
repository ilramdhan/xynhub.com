# Sisa menuju rilis

Dibaca hanya saat mengerjakan P6 atau P7. P6-3 bisa dikerjakan kapan saja dari `main`. P7 menunggu redesign (R8) masuk `main`.

| Urutan | Task | Status |
| --- | --- | --- |
| 1 | P6-2 | Selesai, kecuali pengujian di catatan bawah |
| 2 | P6-3 | Bagian repo selesai. Langkah dashboard menunggu U5, mulai dari langkah 2 `docs/DEPLOYMENT.md` |
| 3 | P7-1 → P7-2 → P7-3 | Menunggu R8 |
| - | P6-5 | Hanya bila jalur server dipilih |

## Menunggu user

Tidak menghalangi redesign.

| # | Kebutuhan | Dibutuhkan pada | Default sementara |
| --- | --- | --- | --- |
| U1 | File logo SVG. Tidak ada satu pun di folder brand | P7 | Wordmark "XYN" dengan DM Sans 600 |
| U2 | Izin menampilkan nama klien tekstil (2 studi kasus) | P7 | Ditulis "Perusahaan tekstil" |
| U3 | Akun media sosial mana yang sudah aktif. Dokumen brand masih menandai "Claim now" | P7 | Hanya email dan WhatsApp |
| U4 | Tanggal efektif Privacy Policy dan ToS, serta review hukum | P7 | Halaman ditandai noindex |
| U5 | Vercel Pro, akses proyek Vercel lama yang memegang `xynhub.com`, Cloudflare, Upstash, key Turnstile, dan layanan pemantau uptime | P6 | Test key Turnstile |
| U6 | Backend untuk menerima lead | Sebelum form aktif di produksi | Form menampilkan WhatsApp dan email |
| U7 | Foto asli founder atau tempat kerja | P7 | Tanpa foto. Tidak memakai foto stok sebagai tim |
| U8 | Screenshot proyek yang boleh dipublikasikan | P7 | Diagram modul sistem |
| U9 | ID Google Analytics 4 | P6 | Analitik mati, tanpa banner |

## Task

### P6-3. Vercel, Cloudflare, dan CD · langsung, keamanan · bagian repo selesai

- **Butuh user:** U5 · **Baca:** CICD (Vercel, gerbang rilis), SECURITY
- **File:** `docs/DEPLOYMENT.md`, `.github/workflows/{smoke,scheduled}.yml`
- **Langkah:**
  1. Runbook dua jalur: env per environment termasuk `APP_ENV` dan Corepack, DNS, firewall, rate limit, widget Turnstile, rollback, dan rotasi secret.
  2. Hubungkan integrasi Git Vercel dan wajibkan `ci-ok` di Deployment Checks. Perubahan di dashboard dilakukan user atau setelah izin eksplisit.
  3. `smoke.yml` memakai `repository_dispatch` dan checkout `main`, sesuai CICD. Validasi host URL sebelum bypass secret dikirim.
  4. `scheduled.yml` untuk audit mingguan. Pasang pemantau uptime.
- **Selesai jika:** commit dengan `ci-ok` merah tidak pernah mendapat domain produksi, dan rollback pernah dicoba.
- **Verifikasi:** uji keduanya di proyek Vercel sebelum domain asli dipasang. E2e smoke dan checklist rilis SECURITY terhadap URL preview.

### P6-5. CD ke server sendiri · keamanan

- **Bergantung:** P6-2. Kerjakan hanya bila user memilih jalur server
- **Baca:** CICD (server sendiri) · **File:** `.github/workflows/release-image.yml`, `deploy/deploy.sh`
- **Langkah:** build, scan, dan push ke GHCR. Script deploy bergilir dengan validasi digest, pemeriksaan sehat, dan rollback.
- **Selesai jika:** deploy dan rollback berjalan tanpa request gagal.
- **Verifikasi:** `shellcheck`, lalu deploy image yang sengaja tidak sehat di mesin uji sambil mengirim request terus-menerus

### P7-1. Audit · berat, review fable

- **Langkah:** visual, gerak, dan aksesibilitas sudah diaudit di R8-1. Di sini satu reviewer Fable memeriksa keamanan dengan `security-review` dan `supply-chain-risk-auditor`, dan satu reviewer memeriksa perubahan tampilan setelah R8. Orchestrator membuktikan tiap temuan.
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

## Catatan

| Task | Catatan |
| --- | --- |
| P6-3 | Belum terbukti dan butuh akun: `ci-ok` merah tidak mendapat domain, latihan rollback, smoke dan checklist SECURITY terhadap preview, pemantau uptime. `smoke.yml` baru diuji terhadap server dan proxy tiruan. Sampai GitHub Variables dan Secret diisi, smoke akan merah pada setiap deployment |
| P6-3, P7-3 | `xynhub.com` sekarang menayangkan situs lama dari proyek Vercel lain, dan `www` di-proxy Cloudflare. Domain dipindah hanya setelah izin user |
| Dependency | `pnpm audit` tanpa `--prod` menemukan 7 kerentanan (1 kritis, 5 tinggi, 1 sedang), semuanya dari `@hey-api/openapi-ts`. Hanya alat dev, dan CI hanya memeriksa `--prod`. Dependabot alerts belum aktif |
| Form, P7-1 | Pengumuman pembaca layar belum diuji dengan pembaca layar sungguhan |
| Form, P7-2 | Uji manual autofill Chrome, Safari, dan Bitwarden: bila honeypot `website` ikut terisi, lead dibuang tetapi pengunjung melihat pesan sukses |
| Form | Bila script Turnstile gagal dimuat, tidak ada tombol muat ulang. Pengunjung diarahkan ke WhatsApp dan email |
| P6-2 | Belum diuji: revalidasi di filesystem read-only setelah lebih dari 1 jam, env tidak valid menjadi `unhealthy`, dan e2e terhadap container. `playwright.config.ts` selalu menjalankan server sendiri, jadi e2e container butuh config sementara |
| P6-3, P6-5 | Header mengikuti `SITE_URL` saat build, jadi image produksi dibuild dengan domain aslinya. HSTS dan `upgrade-insecure-requests` belum diuji di browser lewat https. Fitur Cloudflare yang menyisipkan script kemungkinan diblokir CSP |
| U9 | Sebelum ID GA4 asli dipasang: Kebijakan Privasi harus menyebut Google Analytics, cookie `_ga`, dan cara menarik izin (U4). Di properti GA4, aktifkan "page changes based on browser history events" dan matikan "Form interactions" |
| U9, P6-3 | Analitik baru diuji dengan `gtag.js` tiruan. Uji request `collect` dan CSP dengan ID asli di preview |
| P6-5 | Jeda antar replika saat deploy bergilir minimal 5 detik setelah replika sehat, agar Caddy ikut menandainya sehat. Tolak image dengan `APP_ENV` selain `production`. Tunnel diarahkan ke `http://caddy:8080` |
| U4 | Setelah dokumen hukum disetujui: hapus `robots` di `legal/[doc]/page.tsx`, tambahkan kedua halaman ke `src/app/sitemap.ts`, dan sesuaikan `e2e/seo.spec.ts` serta `e2e/reading.spec.ts` |
| U1, U3 | `icon.png`, `favicon.ico`, dan gambar OG memakai wordmark sementara. JSON-LD `Organization` belum punya `logo` dan `sameAs`. Isi di `src/lib/json-ld.tsx` |
| P6-3 | Status indeks mengikuti `APP_ENV` saat build. Setelah rilis, uji JSON-LD di Rich Results Test, karena alat itu butuh URL publik |
| P7-3, U4 | Dokumen hukum ID lebih pendek dari EN di sumbernya. Privacy ID tanpa retensi, keamanan, cookie, pihak ketiga, anak, dan perubahan. Terms ID tanpa garansi, batas tanggung jawab, pengakhiran, open source, dan perubahan. Negosiasi sengketa 30 hari hanya di ID |
| P7-3, U4 | Privacy belum menyebut Turnstile, rate limit berbasis IP, dan email waitlist, tetapi menyebut analitik yang belum aktif. Terms EN 8.1 diisi "30 to 90 days, as defined in the Project Agreement" atas permintaan user |
| P6-3 | Upstash dan Turnstile baru diuji dengan jawaban tiruan. Uji dengan akun asli. Preview dengan secret asli butuh `SITE_URL` yang sama dengan host preview |
| PR Dependabot pertama | Setelah squash merge, periksa CI `main`. Upload CodeQL bisa gagal bila run itu mendapat token read-only |
| Pengaturan GitHub | Jangan aktifkan CodeQL default setup, karena berbenturan dengan CodeQL di `ci.yml`. Dependabot security updates masih nonaktif, menunggu keputusan user |
