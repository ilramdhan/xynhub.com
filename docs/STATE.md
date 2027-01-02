# State

Satu-satunya catatan posisi proyek. Perbarui setiap task selesai. Jaga tetap pendek: hapus catatan yang sudah tidak berlaku, dan simpan log dua wave terakhir saja.

**Wave aktif:** R3 (design system dan shell)
**Task berikutnya:** R3-1. Kerjakan `docs/prompts/r3.md` di branch `redesign`. Arah terpilih ada di D-41
**Base review:** R2 dimulai dari `fbeec7c`. Base R3 diisi di awal wave
**Terakhir diperbarui:** 2027-01-02

Situs versi pertama (P0 sampai P5, sebagian besar P6, dan P8) sudah ada di `main`. Sisa rilis dan kebutuhan dari user (U1 sampai U9) ada di `docs/RELEASE.md`.

## Wave

| Wave | Status |
| --- | --- |
| R1 Persiapan | Selesai |
| R2 Arah visual | Selesai |
| R3 Design system dan shell | Belum |
| R4 Beranda dan form | Belum |
| R5 Layanan, portofolio, bacaan | Belum |
| R6 Tentang, ekosistem, halaman sistem | Belum |
| R7 Gerak dan pembersihan | Belum |
| R8 QA dan gabung | Belum |

## Catatan untuk redesign

| Topik | Catatan |
| --- | --- |
| R3 sampai R7 | Kebutuhan halaman dibaca dari `docs/redesign/INVENTORY.md`. Screenshot lama ada di `.design/old/`, 134 file, hanya untuk reviewer uji beda. Diambil dengan reduced motion |
| R3-1 | Prototipe ada di `src/app/[locale]/dev/prototypes/`, dibuka di `/id/dev/prototypes`. Hapus foldernya setelah DESIGN.md baru selesai. Riset, screenshot, dan dua review ada di `.design/research/` dan `.design/r2/`, hanya di checkout utama |
| R3-1, R3-3 | Ketiga prototipe meluap pada font root 200% di 320px: Bedah 142 sampai 201px, Mulai 60 sampai 105px, Indeks 57px. Tombol header dan dock keluar layar (`mulai.module.css:239-280`). Shell baru wajib lulus uji ini |
| R3-3 | Dock `mulai` menutup sebagian pilihan di 1366x650 menurut reviewer. Dock bersama banner izin analitik belum diuji. Header dan footer prototipe bukan landmark, karena berada di dalam `<main>` |
| R3-1 | Font `Atkinson Hyperlegible Next` di `mulai` tidak punya metrik fallback di Next, jadi teks bisa bergeser saat font dimuat. Ganti font atau tulis metriknya sendiri |
| R4-1 | Kalimat pilihan kebutuhan di `mulai/copy.ts` adalah copy baru yang diringkas dari data. Minta persetujuan user bersama beranda |
| `pnpm start` | Membalas 500 tanpa env runtime. Muat dulu: `set -a; . ./.env.local; set +a` |
| R3-2 | `navigation-menu`, `dropdown-menu`, `sonner`, dan `skeleton` hanya dipakai `/dev/ui`. Kandidat dihapus |
| R6-2 | HTML server untuk 404 kosong, jadi tanpa JavaScript halamannya kosong, dan meta robots muncul dua kali. `/foo.bar` mendapat 404 bawaan Next berbahasa Inggris. Dilaporkan saat R1-2, belum diperiksa ulang |
| R4-2 | Dari membaca kode, belum diuji: `/contact?service=...` mungkin dihitung sebagai form terisi, sehingga muat ulang saat izin analitik ditarik tertunda |
| E2E di CI | `no page breaks the policy, id` di `security.spec.ts` sekali kehabisan waktu 90 detik di PR #15 lalu lulus saat diulang. Biasanya selesai dalam 22 sampai 29 detik. Penyebabnya belum diketahui |
| P7-2 | JS awal `/contact` sekitar 214 KiB gzip, melewati anggaran 200 KB. Sebelum P4-3 sudah 211 KiB, terutama karena Select Radix. Mengganti kedua Select dengan `<select>` bawaan seperti waitlist (D-37) adalah jalan terpendek |
| Analitik | Banner hanya menempel di bawah layar bila tingginya paling banyak 40% layar. Selain itu ia berada di bawah footer. Bila izin ditarik saat form terisi, `gtag.js` langsung dinonaktifkan dan baru dibuang saat pindah halaman. Pada 320x700 banner menutupi sebagian CTA kedua di hero sampai pengunjung memilih atau menggulir. Klik tengah pada link WhatsApp tidak dihitung |
| `pnpm dev` | Next menulis blok aturannya ke `AGENTS.md` setiap dijalankan. Jangan di-commit. Bisa dimatikan dengan `agentRules: false` di `next.config.ts` |
| shadcn CLI | `shadcn add` 4.24.1 memasang dependency `cn` dan mengimpornya. Kembalikan, lalu pakai `cn` dari `src/lib/utils.ts` |
| Halaman dev | `/en/dev/ui` sengaja hanya berbahasa Indonesia, karena alat internal |
| Studi kasus | Tautan GitHub founder di sumber tidak dimuat, karena kontrak API tidak punya field-nya |
| P3 | `[locale]/page.tsx` memakai `dynamicParams = false` agar locale asing tidak menjadi 404 yang di-cache. Pasang juga di halaman tanpa slug. Jangan di layout, karena slug baru ikut tertolak. `getService` dan sejenisnya mengembalikan `null` bila slug tidak ada |
| Artikel | Gambar Markdown hanya menampilkan `alt`. Judul catatan kaki GFM masih "Footnotes" di ID. Indeks membaca halaman pertama API saja |
| Konten satu bahasa | Tombol bahasa di header tetap menuju 404 bila detail belum diterjemahkan. Belum terjadi, karena semua konten mock dwibahasa |
| P3 | Kata ID yang panjang terpotong pada ukuran H1 di ponsel. Uji setiap H1 di 320 dan 390 |
| U4 | H1 Privacy ID adalah "Privasi", karena "Kebijakan" terpotong di 320px |
| P3-1 | `next.config.ts` belum mengizinkan host gambar luar, padahal kontrak membolehkan URL https untuk `cover`. Baru perlu saat gambar pertama ada |
| Sesi baru | `pnpm check` dan `pnpm build` butuh env. Di checkout atau worktree baru jalankan `cp .env.example .env.local` dulu |
| P7-1, P7-2 | Selama transisi halaman (200ms), isi halaman tidak menerima klik karena batasan browser. Header dan footer tetap bisa diklik. `::view-transition` dipotong 4rem dari atas, jadi ikuti bila tinggi header berubah |
| P7-1 | Filter `/work` tetap tampil tetapi mati bila file JS gagal dimuat. Semua proyek tetap terbaca |
| `/work` | Indeks membaca halaman pertama API saja, 12 proyek. Ikuti `meta.nextCursor` bila lebih |
| Disk | Tiap worktree butuh sekitar 800 MB. Satu run e2e di W7 gagal karena `ENOSPC` saat disk hampir penuh. Periksa `df -h` sebelum mengirim implementer paralel |
| E2E paralel | Dua `pnpm start` bersamaan di checkout yang sama bertabrakan saat menyalin `.next/static`. Naikkan `--workers`, jangan memakai dua shard |

## Log

Terbaru di atas. Format: `tanggal · task · hasil · bukti verifikasi`. Log lama: `git show 30f9af4:docs/STATE.md`.

- 2027-01-02 · R2-3 · dua reviewer terpisah memilih urutan yang sama: Mulai, Bedah, Indeks. User menyerahkan pilihan ke agent, dicatat di D-41 · luapan teks 200% dan pilihan yang tercentang sejak awal diulang orchestrator dan terbukti
- 2027-01-02 · R2-2 · prototipe `bedah`, `indeks`, `mulai`, dan picker (`0d6bc0c`) · `pnpm check` 392 test, build lulus, 360 dari 360 pemeriksaan browser (320 sampai 1440, axe, konsol, kedua tema, ID dan EN). `pnpm e2e` tidak dijalankan. Perangkat fisik dan pembaca layar belum diuji
- 2027-01-02 · R2-1 · tiga riset terukur di `.design/research/{home,pages,nav-forms}.md` (tidak di-commit) · dibaca orchestrator, tiga arah ditetapkan
- 2027-01-02 · R1-3 · DESIGN, PRODUCT, AGENTS, WORKFLOW, CONTENT, dan rules tidak lagi mengunci tampilan lama (`321a899`) · `pnpm check` lulus, grep nama skill lama hanya menemukan catatan di PLAN
- 2027-01-02 · R1-2 · INVENTORY dan 134 screenshot (`0d361f7`), lalu 13 temuan reviewer diperbaiki, tanpa temuan berat · `pnpm check` lulus. `pnpm e2e` tidak dijalankan karena tidak ada kode aplikasi yang berubah
- 2027-01-02 · R1-1 · 16 skill Emil disalin dari `f5ea3bc`, tiga skill lama dihapus (`36b5ebb`) · isi sama dengan sumber, tanpa script, `pnpm check` lulus
- 2027-01-02 · redesign · rencana R1 sampai R8 dan prompt per wave ditulis, PLAN dan STATE diringkas, sisa rilis dipindah ke `docs/RELEASE.md`. Di-commit di `8f059e1`
