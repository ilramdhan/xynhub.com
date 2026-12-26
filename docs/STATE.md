# State

Satu-satunya catatan posisi proyek. Perbarui setiap task selesai.

**Wave aktif:** W1
**Task berikutnya:** P0-3
**Terakhir diperbarui:** 2026-12-26

**Base review:** `e93d42b`, branch `wave/1`

## Progres

| Fase | Status | Catatan |
| --- | --- | --- |
| Persiapan dokumen | Selesai | Belum ada kode aplikasi |
| P0 Fondasi repo | Berjalan | P0-1 dan P0-2 selesai |
| P1 Design system dan shell | Belum | |
| P2 Kontrak, mock, konten | Belum | |
| P3 Halaman | Belum | |
| P4 Form dan proteksi | Belum | |
| P5 Motion dan 3D | Belum | |
| P6 Hardening dan deploy | Belum | |
| P7 QA dan rilis | Belum | |
| P8 Serah terima backend | Belum | |

## Wave

| Wave | Status |
| --- | --- |
| W1 | Berjalan |
| W2 | Belum |
| W3 | Belum |
| W4 | Belum |
| W5 | Belum |
| W6 | Belum |
| W7 | Belum |
| W8 | Belum |
| W9 | Belum |
| W10 | Belum |
| W11 | Belum |
| W12 | Belum |
| W13 | Belum |

## Menunggu user

Tidak menghalangi P0 sampai P5, kecuali disebutkan.

| # | Kebutuhan | Dibutuhkan pada | Default sementara |
| --- | --- | --- | --- |
| U1 | File logo SVG. Tidak ada satu pun di folder brand | P7 | Wordmark "XYN" dengan Syne 800 |
| U2 | Izin menampilkan nama PT. Mutu Gading Tekstil (2 studi kasus) | P7 | Ditulis "Perusahaan tekstil" |
| U3 | Akun media sosial mana yang sudah aktif. Dokumen brand masih menandai "Claim now" | P7 | Hanya email dan WhatsApp |
| U4 | Tanggal efektif Privacy Policy dan ToS, serta review hukum | P7 | Halaman ditandai noindex |
| U5 | Akses Vercel, Cloudflare, Upstash, dan key Turnstile | P6 | Test key Turnstile |
| U6 | Backend untuk menerima lead | Sebelum form aktif di produksi | Form menampilkan WhatsApp dan email |
| U7 | Foto asli founder atau tempat kerja | P7 | Tanpa foto. Tidak memakai foto stok sebagai tim |
| U8 | Screenshot proyek yang boleh dipublikasikan | P7 | Diagram modul sistem |
| U9 | ID Google Analytics 4 | P6 | Analitik mati, tanpa banner |
| U11 | Menyetujui isi layanan dan diagram studi kasus | Akhir P2-2 | Tidak ada, P3-0 menunggu |

## Log

Terbaru di atas. Format: `tanggal · task · hasil · bukti verifikasi`.

- 2026-12-26 · P0-2 · ESLint, Prettier, Vitest, Playwright. `pnpm start` menjalankan server standalone karena `next start` tidak mendukung `output: standalone` · check, build, dan 3 e2e lulus, 3 import terlarang ditolak lint
- 2026-12-26 · P0-1 · aplikasi Next.js kosong · install frozen, typecheck, dan build lulus dari kondisi bersih, `tmp-dir` dan `.env.local` di-ignore
- 2026-12-26 · persiapan · 34 task disusun menjadi 13 wave. User memilih repo tetap publik dan mengizinkan push `main` pertama
- 2026-12-26 · persiapan · commit awal di `main`, belum di-push
- 2026-12-26 · persiapan · 15 temuan audit dokumen dan 3 catatan ringan diperbaiki · lint OpenAPI dan pemeriksaan silang dokumen
- 2026-12-26 · persiapan · DESIGN direvisi dengan skill desain, 10 skill ditambahkan ke repo · belum ada UI yang bisa diuji
- 2026-12-26 · persiapan · dokumen, kontrak API, dan rencana fase ditulis
