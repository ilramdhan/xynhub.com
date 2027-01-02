# State

Satu-satunya catatan posisi proyek. Perbarui setiap task selesai. Jaga tetap pendek: hapus catatan yang sudah tidak berlaku, dan simpan log dua wave terakhir saja.

**Wave aktif:** R1 (redesign total, D-39)
**Task berikutnya:** R1-1. Kerjakan `docs/prompts/r1.md`
**Base review:** diisi di awal wave
**Terakhir diperbarui:** 2027-01-02

Situs versi pertama (P0 sampai P5, sebagian besar P6, dan P8) sudah ada di `main`. Sisa rilis dan kebutuhan dari user (U1 sampai U9) ada di `docs/RELEASE.md`.

## Wave

| Wave | Status |
| --- | --- |
| R1 Persiapan | Belum |
| R2 Arah visual | Belum |
| R3 Design system dan shell | Belum |
| R4 Beranda dan form | Belum |
| R5 Layanan, portofolio, bacaan | Belum |
| R6 Tentang, ekosistem, halaman sistem | Belum |
| R7 Gerak dan pembersihan | Belum |
| R8 QA dan gabung | Belum |

## Catatan untuk redesign

| Topik | Catatan |
| --- | --- |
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

- 2027-01-02 · redesign · rencana R1 sampai R8 dan prompt per wave ditulis, PLAN dan STATE diringkas, sisa rilis dipindah ke `docs/RELEASE.md`. Belum di-commit, R1 yang meng-commit · belum ada kode yang berubah
