---
paths:
  - "src/components/**"
  - "src/app/**/*.tsx"
  - "src/app/globals.css"
---

# Motion

Batas gerak ada di `DESIGN.md`. Efek, durasi, easing, dan alatnya ditentukan di R3-1. Setelah itu jangan menambah efek di luar daftarnya.

- Sebutkan alasan tiap animasi. Tidak ada alasan berarti tidak dibuat.
- Tidak ada `ease-in`, `transition-all`, atau `scale(0)`. Gerak UI di bawah 300ms, kecuali dialog, sheet, toast, dan momen yang terdaftar. Hover bergerak hanya untuk pointer halus.
- CSS dan WAAPI lebih dulu. Bila memakai GSAP: lewat `useGSAP` dengan `scope`, di dalam `gsap.matchMedia()`, dan dimuat dinamis.
- Utamakan `transform` dan `opacity`. Jangan menulis React state pada setiap frame.
- Tanpa JavaScript dan dengan reduced motion, semua konten terlihat dan urutannya masuk akal.
- H1 dan elemen LCP tidak pernah disembunyikan sebelum animasi.
- Animasi bisa diinterupsi. Uji klik cepat, pindah halaman, lalu kembali: tidak ada listener atau ScrollTrigger yang tertinggal.
