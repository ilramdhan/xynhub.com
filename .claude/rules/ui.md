---
paths:
  - "src/app/**/*.tsx"
  - "src/components/**"
  - "src/app/globals.css"
---

# UI

Baca `DESIGN.md` sebelum mengubah tampilan, lalu ikuti jalur desain UI dan gerbang anti-slop di `docs/WORKFLOW.md`.

- Pakai `Section`, `Container`, `PageHeader`, dan `CtaBand`. Halaman tidak menulis padding section sendiri.
- Tidak ada hex, `rgb()`, atau nilai sembarang seperti `mt-[13px]`. Jika token kurang, ubah `DESIGN.md` dulu.
- `#669FFF` dan `#99BFFF` tidak untuk teks di latar terang.
- `"use client"` sedalam mungkin di pohon komponen, bukan di `page.tsx` atau `layout.tsx`.
- Tidak ada teks hardcode. Copy dari `messages/` atau props. Link internal memakai `Link` dari `src/i18n/navigation`.
- Gambar memakai `next/image` dengan dimensi. `alt` kosong hanya untuk dekorasi.
- Tanpa label di atas judul, grid kartu ikon seragam, kartu bersarang, atau fade-in per section.
- HTML semantik, satu H1, semua kontrol bisa dipakai keyboard dan punya nama.
- Periksa 390, 768, 1024, 1440, light dan dark, ID dan EN.
