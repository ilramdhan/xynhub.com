# State

Satu-satunya catatan posisi proyek. Perbarui setiap task selesai.

**Wave aktif:** W12
**Task berikutnya:** P6-3, sisa langkah di dashboard. Ikuti `docs/DEPLOYMENT.md` dari langkah 2 (U5)
**Terakhir diperbarui:** 2026-12-27

**Base review:** `88dad3e`, branch `wave/12`

## Progres

| Fase | Status | Catatan |
| --- | --- | --- |
| Persiapan dokumen | Selesai | Belum ada kode aplikasi |
| P0 Fondasi repo | Selesai | PR #1 |
| P1 Design system dan shell | Selesai | |
| P2 Kontrak, mock, konten | Selesai | Isi layanan dan diagram disetujui user |
| P3 Halaman | Selesai | Beranda disetujui user |
| P4 Form dan proteksi | Berjalan | P4-1, P4-2, dan P4-3 selesai |
| P5 Motion | Selesai | P5-3 dibatalkan (D-34) |
| P6 Hardening dan deploy | Berjalan | P6-1, P6-2, dan P6-4 selesai, kecuali uji revalidasi dan ID GA4 asli. P6-3 menunggu akun |
| P7 QA dan rilis | Belum | |
| P8 Serah terima backend | Selesai | Keputusan untuk sesi backend ada di akhir `docs/BACKEND_HANDOFF.md` |

## Wave

| Wave | Status |
| --- | --- |
| W1 | Selesai |
| W2 | Selesai |
| W3 | Selesai |
| W4 | Selesai |
| W5 | Selesai |
| W6 | Selesai |
| W7 | Selesai |
| W8 | Selesai |
| W9 | Selesai |
| W10 | Selesai |
| W11 | Selesai |
| W12 | Berjalan. Bagian repo selesai, bagian dashboard menunggu U5 |
| W13 | Belum |

## Menunggu user

Tidak menghalangi P0 sampai P5, kecuali disebutkan.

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

## Catatan untuk task berikutnya

| Task | Catatan |
| --- | --- |
| P6-3 | Belum terbukti dan butuh akun: `ci-ok` merah tidak mendapat domain, latihan rollback, smoke dan checklist SECURITY terhadap preview, pemantau uptime. `smoke.yml` baru diuji terhadap server dan proxy tiruan. Sampai GitHub Variables dan Secret diisi, smoke akan merah pada setiap deployment |
| P6-3, P7-3 | `xynhub.com` sekarang menayangkan situs lama dari proyek Vercel lain, dan `www` di-proxy Cloudflare. Domain dipindah hanya setelah izin user |
| E2E di CI | `no page breaks the policy, id` di `security.spec.ts` sekali kehabisan waktu 90 detik di PR #15 lalu lulus saat diulang. Biasanya selesai dalam 22 sampai 29 detik. Penyebabnya belum diketahui |
| Dependency | `pnpm audit` tanpa `--prod` menemukan 7 kerentanan (1 kritis, 5 tinggi, 1 sedang), semuanya dari `@hey-api/openapi-ts`. Hanya alat dev, dan CI hanya memeriksa `--prod`. Dependabot alerts belum aktif |
| P7-1 | Daftar langkah "Cara kerja" bisa terpotong di 1024x600 bila hanya teks yang diperbesar 200% lewat CSS. Daftar itu dekoratif, isi langkah tetap terbaca di kanan |
| P7-2 | JS awal `/contact` sekitar 214 KiB gzip, melewati anggaran 200 KB. Sebelum P4-3 sudah 211 KiB, terutama karena Select Radix. Mengganti kedua Select dengan `<select>` bawaan seperti waitlist (D-37) adalah jalan terpendek |
| Form, P7-1 | Pengumuman pembaca layar belum diuji dengan pembaca layar sungguhan |
| Form, P7-2 | Uji manual autofill Chrome, Safari, dan Bitwarden: bila honeypot `website` ikut terisi, lead dibuang tetapi pengunjung melihat pesan sukses |
| Form | Bila script Turnstile gagal dimuat, tidak ada tombol muat ulang. Pengunjung diarahkan ke WhatsApp dan email |
| P6-2 | Belum diuji: revalidasi di filesystem read-only setelah lebih dari 1 jam, env tidak valid menjadi `unhealthy`, dan e2e terhadap container. `playwright.config.ts` selalu menjalankan server sendiri, jadi e2e container butuh config sementara |
| P6-3, P6-5 | Header mengikuti `SITE_URL` saat build, jadi image produksi dibuild dengan domain aslinya. HSTS dan `upgrade-insecure-requests` belum diuji di browser lewat https. Fitur Cloudflare yang menyisipkan script kemungkinan diblokir CSP |
| U9 | Sebelum ID GA4 asli dipasang: Kebijakan Privasi harus menyebut Google Analytics, cookie `_ga`, dan cara menarik izin (U4). Di properti GA4, aktifkan "page changes based on browser history events" dan matikan "Form interactions" |
| U9, P6-3 | Analitik baru diuji dengan `gtag.js` tiruan. Uji request `collect` dan CSP dengan ID asli di preview |
| Analitik | Banner hanya menempel di bawah layar bila tingginya paling banyak 40% layar. Selain itu ia berada di bawah footer. Bila izin ditarik saat form terisi, `gtag.js` langsung dinonaktifkan dan baru dibuang saat pindah halaman. Pada 320x700 banner menutupi sebagian CTA kedua di hero sampai pengunjung memilih atau menggulir. Klik tengah pada link WhatsApp tidak dihitung |
| P6-5 | Jeda antar replika saat deploy bergilir minimal 5 detik setelah replika sehat, agar Caddy ikut menandainya sehat. Tolak image dengan `APP_ENV` selain `production`. Tunnel diarahkan ke `http://caddy:8080` |
| `pnpm dev` | Next menulis blok aturannya ke `AGENTS.md` setiap dijalankan. Jangan di-commit. Bisa dimatikan dengan `agentRules: false` di `next.config.ts` |
| shadcn CLI | `shadcn add` 4.24.1 memasang dependency `cn` dan mengimpornya. Kembalikan, lalu pakai `cn` dari `src/lib/utils.ts` |
| Halaman dev | `/en/dev/ui` sengaja hanya berbahasa Indonesia, karena alat internal |
| Studi kasus | Tautan GitHub founder di sumber tidak dimuat, karena kontrak API tidak punya field-nya |
| P3 | `[locale]/page.tsx` memakai `dynamicParams = false` agar locale asing tidak menjadi 404 yang di-cache. Pasang juga di halaman tanpa slug. Jangan di layout, karena slug baru ikut tertolak. `getService` dan sejenisnya mengembalikan `null` bila slug tidak ada |
| Artikel | Gambar Markdown hanya menampilkan `alt`. Judul catatan kaki GFM masih "Footnotes" di ID. Indeks membaca halaman pertama API saja |
| U4 | Setelah dokumen hukum disetujui: hapus `robots` di `legal/[doc]/page.tsx`, tambahkan kedua halaman ke `src/app/sitemap.ts`, dan sesuaikan `e2e/seo.spec.ts` serta `e2e/reading.spec.ts` |
| U1, U3 | `icon.png`, `favicon.ico`, dan gambar OG memakai wordmark sementara. JSON-LD `Organization` belum punya `logo` dan `sameAs`. Isi di `src/lib/json-ld.tsx` |
| Konten satu bahasa | Tombol bahasa di header tetap menuju 404 bila detail belum diterjemahkan. Belum terjadi, karena semua konten mock dwibahasa |
| P6-3 | Status indeks mengikuti `APP_ENV` saat build. Setelah rilis, uji JSON-LD di Rich Results Test, karena alat itu butuh URL publik |
| P3 | Kata ID yang panjang terpotong pada ukuran H1 di ponsel. Uji setiap H1 di 320 dan 390 |
| P7-3, U4 | Dokumen hukum ID lebih pendek dari EN di sumbernya. Privacy ID tanpa retensi, keamanan, cookie, pihak ketiga, anak, dan perubahan. Terms ID tanpa garansi, batas tanggung jawab, pengakhiran, open source, dan perubahan. Negosiasi sengketa 30 hari hanya di ID |
| P7-3, U4 | Privacy belum menyebut Turnstile, rate limit berbasis IP, dan email waitlist, tetapi menyebut analitik yang belum aktif. Terms EN 8.1 diisi "30 to 90 days, as defined in the Project Agreement" atas permintaan user |
| U4 | H1 Privacy ID adalah "Privasi", karena "Kebijakan" terpotong di 320px |
| P6-3 | Upstash dan Turnstile baru diuji dengan jawaban tiruan. Uji dengan akun asli. Preview dengan secret asli butuh `SITE_URL` yang sama dengan host preview |
| P3-1 | "Diperbarui paling cepat tiap 1 jam" di `docs/BACKEND_HANDOFF.md` mengikuti rencana di ARCHITECTURE. Cocokkan setelah `revalidate` dipasang |
| P3-1 | `next.config.ts` belum mengizinkan host gambar luar, padahal kontrak membolehkan URL https untuk `cover`. Baru perlu saat gambar pertama ada |
| P7-2 | Judul tidak bergerak bila GSAP tiba lebih dari 300ms setelah halaman terlihat. Angka itu belum diuji di perangkat nyata atau CPU lambat |
| Judul layanan dan proyek | Garis bawah link hanya muncul saat hover, jadi di layar sentuh tampak seperti judul biasa. Mengikuti prototipe yang disetujui. Tanyakan ke user bila ada umpan balik |
| Diagram di ponsel | Label mengikuti lebar slide, jadi tidak ikut membesar pada teks 200%. Daftar teksnya ikut membesar |
| Sesi baru | `pnpm check` dan `pnpm build` butuh env. Di checkout atau worktree baru jalankan `cp .env.example .env.local` dulu |
| PR Dependabot pertama | Setelah squash merge, periksa CI `main`. Upload CodeQL bisa gagal bila run itu mendapat token read-only |
| Pengaturan GitHub | Jangan aktifkan CodeQL default setup, karena berbenturan dengan CodeQL di `ci.yml`. Dependabot security updates masih nonaktif, menunggu keputusan user |

| Halaman baru | `PageHeader` memberi gaya tombol ke anak langsungnya. Bungkus isi selain tombol dengan `<div>` |
| Halaman baru | Pakai `pageMetadata`, `Breadcrumb`, `TitleLink`, dan `CaseStudyDiagram`. Uji juga teks 200% di 320px. Grid butuh `grid-cols-1` agar isi panjang tidak melebarkan halaman |
| P7-1 | Pada teks 200% di 390px, kata panjang di H1 dan `CtaBand` terpotong. Bila hanya teks yang diperbesar 200% lewat CSS, header melebarkan halaman 1440px. Tidak terjadi lewat pengaturan ukuran font browser |
| P7-1, P7-2 | Selama transisi halaman (200ms), isi halaman tidak menerima klik karena batasan browser. Header dan footer tetap bisa diklik. `::view-transition` dipotong 4rem dari atas, jadi ikuti bila tinggi header berubah |
| P7-2 | Tombol magnetik membuat pengguna mouse mengunduh GSAP di semua halaman ber-`CtaBand`. Ponsel tidak terkena. Bila perlu dihemat, lepas `Magnetic` dari `CtaBand` |
| P7-1 | Filter `/work` tetap tampil tetapi mati bila file JS gagal dimuat. Semua proyek tetap terbaca |
| `/work` | Indeks membaca halaman pertama API saja, 12 proyek. Ikuti `meta.nextCursor` bila lebih |
| Disk | Tiap worktree butuh sekitar 800 MB. Satu run e2e di W7 gagal karena `ENOSPC` saat disk hampir penuh. Periksa `df -h` sebelum mengirim implementer paralel |
| E2E paralel | Dua `pnpm start` bersamaan di checkout yang sama bertabrakan saat menyalin `.next/static`. Naikkan `--workers`, jangan memakai dua shard |

## Log

Terbaru di atas. Format: `tanggal · task · hasil · bukti verifikasi`.

- 2026-12-27 · CI `main` merah setelah PR #15 · test garis di `motion.spec.ts` gagal bila GSAP tiba lebih dari 300ms setelah halaman terlihat, padahal situs sengaja tidak menggambar ulang. Sudah tidak stabil sejak W11 dan tertutup retry. Hanya test yang diubah · gagal dengan GSAP ditunda 800ms sebelum perbaikan, lulus sesudahnya, 30 pengulangan lulus
- 2026-12-27 · P6-3, bagian repo · `docs/DEPLOYMENT.md`, `smoke.yml`, `scheduled.yml`, enam test `@smoke`, dan `engines.node` dikunci ke 24 (D-38). Review keamanan: 1 tinggi, 1 sedang, 5 rendah. Smoke yang selalu gagal tanpa `.next`, saran secret bypass, dan pemeriksaan HTTPS yang bisa lulus palsu diperbaiki. Risiko pola URL diterima di CICD. Perbaikannya belum direview ulang · check, build, 732 e2e lulus dan 78 dilewati, `actionlint` dan `zizmor` online bersih, smoke mode URL luar lulus. **Belum ada yang dijalankan di Vercel atau GitHub Actions**
- 2026-12-27 · P6-4 · banner persetujuan, GA4 setelah izin, tiga event tanpa data pribadi, dan link pengaturan di footer. Review: 2 sedang, 3 rendah. Banner yang menutupi fokus di layar pendek, isian form yang hilang saat izin ditarik, tab lain, dan klik saat transisi diperbaiki. Perbaikannya belum direview ulang · check, 717 e2e lulus dan 78 dilewati tanpa ID, 206 lulus dan 7 dilewati dengan ID uji, detector tanpa temuan, screenshot dilihat sebelum perbaikan
- 2026-12-27 · P3-7 · review: 1 sedang, 2 rendah, semua diperbaiki dan belum direview ulang · sitemap, robots, manifest, ikon, gambar OG per bahasa, dan JSON-LD. Hanya `APP_ENV=production` yang boleh diindeks · 46 URL sitemap menjawab 200 dan berpasangan, semua link internal dan anchor ditelusuri, build produksi diperiksa: hanya dokumen hukum dan 404 yang noindex, gambar OG dilihat
- 2026-12-26 · P5-4 · crossfade halaman, judul studi kasus berpindah ke detailnya, garis diagram, progres artikel, kartu bertumpuk, dan tombol magnetik. Review: 3 sedang, 2 rendah. Klik header yang hilang, halaman yang menimpa menu mobile, posisi scroll yang bergeser, peringatan GSAP, dan test yang tidak menjaga header diperbaiki. Perbaikannya belum direview ulang · check, build, 709 e2e lulus dan 5 dilewati, test baru gagal pada kode yang salah, screenshot dilihat
- 2026-12-26 · P6-1 · seluruh header dan CSP yang menegakkan, tanpa `includeSubDomains`. Review keamanan: 3 rendah. `SITE_URL` http kini ditolak di produksi, cabang https punya unit test, dan pengecualian respons dicatat di SECURITY. Perbaikannya belum direview ulang · check, build, 27 e2e keamanan di tiga browser dengan Turnstile asli, 4 mutasi CSP tertangkap
- 2026-12-26 · W8 dan W9 · test pertama pada kode gabungan. 7 test gagal: 2 bug kode (penanda langkah mengabaikan tinggi header, klik kedua memindahkan fokus dari tombol kirim), 5 masalah test atau halaman dev. Semua diperbaiki · 364 unit test, 625 e2e lulus dan 5 dilewati, screenshot form dan "Cara kerja" dilihat. Container: 160 request saat replika dimatikan bergantian tanpa gagal, `POST` berjalan selesai saat dihentikan, body besar tidak mematikan replika, user 1000, tanpa IP di log Caddy
- 2026-12-26 · P4-3 · form kontak dan waitlist mengirim, dengan Turnstile, idempotency key, dan pesan tiap kegagalan. Review tanpa browser: 4 sedang, 5 rendah. Diperbaiki, kecuali autofill honeypot yang butuh uji manual. Perbaikannya belum direview ulang · lint, typecheck, build. **Unit test dan e2e belum dijalankan, form belum pernah dicoba di browser**
- 2026-12-26 · P6-2 · image Docker, compose dua replika di belakang Caddy dan `cloudflared`, job `docker` di CI. Review keamanan: 1 tinggi, 1 sedang, 1 rendah. Semua diperbaiki, perbaikannya belum direview ulang · lint, typecheck, build, `docker build`, `caddy validate`, `actionlint`. **Container belum pernah dijalankan, jadi kriteria failover belum terbukti**
- 2026-12-26 · P5-2 · judul beranda per baris dan penanda langkah "Cara kerja". Review tanpa browser: 4 rendah, 3 diperbaiki, 1 dicatat untuk P7-1 · lint, typecheck, build. **Unit test dan e2e belum dijalankan, screenshot belum dilihat**
- 2026-12-26 · P3-5 · indeks dan detail insight, FAQ dengan anchor, dokumen hukum, dan `renderProse`. Accordion Radix dihapus. Review tanpa browser: 1 sedang, 4 rendah. Diperbaiki, kecuali test noindex (catatan P3-7). Perbaikannya belum direview ulang · lint, typecheck, build. **Unit test dan e2e belum dijalankan pada kode gabungan karena dijeda user**
- 2026-12-26 · P3-4 · Tentang dengan diagram arti nama, dan Ekosistem menurut status. Review: 1 sedang, 1 rendah, keduanya diperbaiki. Deskripsi Xyn Hub tidak lagi menyebut komunitas yang masih direncanakan · 328 unit test dan 431 e2e sebelum perbaikan, screenshot dilihat. **Test setelah perbaikan belum dijalankan**
- 2026-12-26 · P3-6 · halaman kontak dan `LeadForm` dengan semua state, belum mengirim. Review: 1 tinggi, 3 sedang, 4 rendah. Halaman melebar saat layanan terpilih, persetujuan yang tampak kosong tetapi terkirim, dan isian yang hilang tanpa JavaScript diperbaiki. Dua rendah diteruskan ke P4-3. Perbaikannya belum direview ulang · check, build, 392 e2e, screenshot dilihat
- 2026-12-26 · P3-3 · indeks studi kasus dengan filter industri dan 12 halaman detail. Review: 2 sedang, 5 rendah. Pilihan filter sebelum hidrasi dan pengumuman hasil diperbaiki, 3 rendah dicatat di atas. Perbaikannya belum direview ulang, dan belum diuji dengan pembaca layar sungguhan · check, build, e2e, test filter diulang 5 kali tanpa gagal
- 2026-12-26 · P3-2 · indeks layanan, empat model kerja sama, dan 12 halaman detail. Review: 1 sedang, 3 rendah. Semua diperbaiki · check, build, e2e termasuk teks 200%, screenshot dilihat
- 2026-12-26 · P5-1 · lima pembungkus motion dan `/dev/motion`, chunk GSAP sekitar 51 KB gzip di luar muatan awal. Review: 1 tinggi, 3 sedang, 4 rendah. Semua diperbaiki kecuali kepala panah (catatan P5-4). Perbaikannya belum direview ulang · check, build, 201 e2e, test motion diulang 3 kali tanpa gagal
- 2026-12-26 · P3-1 · beranda disetujui user, bentuk chevron dihapus atas permintaannya (D-34), CTA header tampil di ponsel, istilah teknis dijelaskan. Review: 1 sedang dan 5 rendah, 3 diperbaiki, 1 dicatat di DESIGN, 2 dicatat di atas · check, build, 183 e2e, Lighthouse mobile performa 100, LCP 0,9 detik, screenshot dilihat
- 2026-12-26 · P3-0 · tiga prototipe oleh Fable, arah A dipilih (D-31), lalu diperbaiki sesuai temuan review. Reviewer pertama memberi B skor rubrik 2 poin lebih tinggi, tetapi keduanya menaruh A di urutan pertama · pemeriksaan otomatis A di 5 lebar tanpa masalah, screenshot dilihat. Versi EN dan perbaikan setelah review belum direview ulang
- 2026-12-26 · tipografi · judul memakai DM Sans 600, Syne dilepas atas permintaan user (D-30) · check, build, 92 e2e, screenshot dilihat
- 2026-12-26 · P8-1 · `docs/BACKEND_HANDOFF.md` dan suite kontrak HTTP. Uji pembaca menemukan 13 celah dokumen, review menemukan 2 sedang dan 5 rendah. Semua diperbaiki · check, 38 test lulus dan 1 dilewati terhadap mock, 39 lulus lewat `CONTRACT_BASE_URL` ke server sementara, 30 mutasi server tertangkap
- 2026-12-26 · P2-3 · copy semua halaman, form, error, meta, dan dokumen hukum. Review: 2 tinggi, 9 sedang, dan 10 rendah. Semua diperbaiki kecuali isi hukum yang menunggu U4 · test render ICU, panjang isian terhadap kontrak, dan kelengkapan dokumen hukum
- 2026-12-26 · P1-4 · header, footer, menu mobile, `PageHeader`, `CtaBand`, 404, dan error. Review: 4 sedang dan 6 rendah. Semua diperbaiki kecuali dua batas 404 dari Next (D-29) · 92 e2e, axe light dan dark, detector tanpa temuan, screenshot dilihat
- 2026-12-26 · P4-2 · endpoint leads, waitlist, dan health lewat satu handler `src/server/submit.ts`. Review Fable P4-1 dan P4-2: tidak ada temuan sedang ke atas, 2 rendah diperbaiki, ditambah koneksi putus yang tercatat sebagai 500 · 273 test, 5 mutasi tertangkap, `curl` ke build standalone, log tanpa data pribadi
- 2026-12-26 · P2-2 · 6 layanan, 6 studi kasus, 3 artikel, 30 FAQ, 9 brand ekosistem dalam ID dan EN · check, build, test kata terlarang, teks ID dibaca penuh terhadap sumber. Review: 5 kalimat dan celah test diperbaiki, 9 mutasi data tertangkap. User menyetujui isi layanan, diagram, dan tagline sub-brand
- 2026-12-26 · P4-1 · guard form dan aturan env D-27. Review keamanan: 1 tinggi, 2 sedang, 3 rendah. Memori habis lewat chunk 1 byte, body yang berhenti, dan sumber IP yang salah diperbaiki. Batas perkiraan Upstash diterima di SECURITY, `Retry-After` backend diteruskan ke P4-2 · 200 test, 10 mutasi tertangkap, serangan diulang pada build standalone dengan heap 256 MB: 100 koneksi dijawab dan ditutup
- 2026-12-26 · P1-3 · 13 komponen shadcn dan `/dev/ui`. Review: 4 temuan diperbaiki (fokus saat loading, tombol tutup Sheet, focus ring accordion, durasi toast) · check, build, 33 e2e dengan axe light dan dark, 404 pada `APP_ENV=production`, detector impeccable tanpa temuan
- 2026-12-26 · P2-1 · klien API, mock, validasi env, dan pemeriksaan `api:*` di CI. Review keamanan: 9 temuan (3 sedang, 6 rendah) diperbaiki, dengan satu batas: `GET` yang di-cache Next dibaca penuh sebelum batas 5 MB diperiksa · check, build, e2e, dan uji mutasi pada klien
- 2026-12-26 · P1-2 · `/id` dan `/en` statis, locale dari `next/root-params` · output build dan e2e redirect
- 2026-12-26 · P1-1 · token, font, dan test kontras. Review P1: 5 temuan diperbaiki. Skill `tailwind-4-docs` dipakai tanpa snapshot dokumentasinya · check, build, screenshot light dan dark, axe tanpa pelanggaran
- 2026-12-26 · P0-4 · squash merge saja, hapus branch otomatis, token Actions read-only, secret scanning, dan ruleset `main` (PR dan `ci-ok` wajib, tanpa force push, tanpa bypass) · dibaca ulang lewat `gh api`. Push langsung ke `main` tidak dicoba
- 2026-12-26 · P0-3 · CI, Dependabot, template PR · `ci-ok` hijau di PR #1 dan di `main`, merah di PR uji #2 yang sengaja gagal. Run Dependabot npm pertama selesai tanpa error dengan pnpm 12.28.0. Review keamanan tanpa temuan sedang ke atas
- 2026-12-26 · P0-2 · ESLint, Prettier, Vitest, Playwright. `pnpm start` menjalankan server standalone karena `next start` tidak mendukung `output: standalone` · check, build, dan 3 e2e lulus, 3 import terlarang ditolak lint
- 2026-12-26 · P0-1 · aplikasi Next.js kosong · install frozen, typecheck, dan build lulus dari kondisi bersih, `tmp-dir` dan `.env.local` di-ignore
- 2026-12-26 · persiapan · 34 task disusun menjadi 13 wave. User memilih repo tetap publik dan mengizinkan push `main` pertama
- 2026-12-26 · persiapan · commit awal di `main`, belum di-push
- 2026-12-26 · persiapan · 15 temuan audit dokumen dan 3 catatan ringan diperbaiki · lint OpenAPI dan pemeriksaan silang dokumen
- 2026-12-26 · persiapan · DESIGN direvisi dengan skill desain, 10 skill ditambahkan ke repo · belum ada UI yang bisa diuji
- 2026-12-26 · persiapan · dokumen, kontrak API, dan rencana fase ditulis
