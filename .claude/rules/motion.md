---
paths:
  - "src/components/motion/**"
  - "src/components/sections/**"
---

# Motion

Efek dan tempatnya ditentukan di `DESIGN.md` bagian Gerak. Jangan menambah efek di luar daftar itu.

- Sebutkan alasan tiap animasi. Tidak ada alasan berarti tidak dibuat.
- Tidak ada `ease-in`, `transition-all`, `scale(0)`, atau UI di atas 300ms. Hover bergerak hanya untuk pointer halus.
- GSAP lewat `useGSAP` dengan `scope`, di dalam `gsap.matchMedia()`. Plugin didaftarkan sekali di `src/components/motion/gsap.ts`.
- Hanya `transform` dan `opacity`, kecuali garis SVG dan tinggi accordion. Jangan menulis React state pada setiap frame.
- Tanpa JavaScript dan dengan reduced motion, semua konten terlihat dan urutannya masuk akal.
- H1 dan elemen LCP tidak pernah disembunyikan sebelum animasi.
- Uji pindah halaman lalu kembali: tidak ada ScrollTrigger yang tertinggal.
