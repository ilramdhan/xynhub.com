# Keputusan

Tambahkan di atas. Jangan menghapus, tandai "diganti oleh D-xx". Format: keputusan, alasan, kapan ditinjau.

| ID | Keputusan | Alasan | Tinjau bila |
| --- | --- | --- | --- |
| D-40 | Redesign dikumpulkan di branch `redesign` dan masuk `main` sekali di akhir R8 | Gabungan per wave akan membuat `main` berisi campuran tampilan lama dan baru, padahal `main` adalah sumber rilis | Redesign selesai |
| D-39 | Semua halaman dirancang ulang dari nol dengan skill Emil Kowalski dan skill desain lain. Keputusan tampilan dan gerak lama dibuka kembali: D-04, D-14, D-15, D-20, D-28, D-31, D-32, dan isi visual DESIGN.md. Tetap berlaku: D-03, D-30 (tanpa Syne tebal), D-34 (tanpa bentuk chevron), serta semua keputusan teknis, keamanan, dan konten | User meminta rombak total dan tidak ingin tampilan lama menjadi acuan | User memilih arah di R2-3 |
| D-38 | `engines.node` dikunci ke `24.x` | Vercel mengikuti `engines` dan memilih Node 26 untuk rentang `>=22.13`, sedangkan CI dan Docker memakai 24 | Runtime pindah ke LTS berikutnya |
| D-37 | Pilihan produk di form waitlist memakai `<select>` bawaan browser. Form kontak tetap memakai Select shadcn | Hanya dua pilihan. Select Radix menaikkan JS awal `/ecosystem` dari sekitar 194 menjadi 213 KiB, melewati anggaran | Pilihannya bertambah banyak atau butuh pencarian |
| D-36 | `@marsidev/react-turnstile` 1.7.0 dipasang untuk widget Turnstile di kedua form | Mengurus pemuatan script, reset, dan pembersihan saat pindah halaman. Sudah direncanakan di ARCHITECTURE | Cloudflare merilis komponen React resmi |
| D-35 | `react-markdown` 10.1.0 dan `remark-gfm` 4.0.1 dipasang untuk artikel dan dokumen hukum. Dirender di server, tanpa HTML mentah | Isinya Markdown dengan tabel. Tanpa JS tambahan di browser, dan HTML mentah dari backend tidak pernah aktif | Artikel butuh komponen interaktif |
| D-34 | Bentuk dua chevron di hero dihapus. Hero hanya teks dan CTA. Hero 3D (P5-3) dibatalkan dan three tidak dipasang | User menilai bentuknya sangat tidak relevan dengan isi. Scene 3D dibuat dari bentuk yang sama. Menggantikan D-19 dan bagian hero di D-31 | User meminta gambar atau 3D lain di hero |
| D-33 | FAQ memakai `<details>` bawaan browser, bukan Accordion Radix. Animasi buka dan tutup lewat `::details-content` bila didukung | Jawaban ada di HTML server, bisa dibuka tanpa JavaScript, ditemukan pencarian di halaman, dan tanpa JS tambahan | Butuh perilaku yang tidak ada di `<details>` |
| D-32 | `gsap` dan `@gsap/react` dipasang. Kodenya hanya dimuat lewat import dinamis setelah hidrasi, dan tidak diunduh saat reduced motion. Pembungkus di `components/motion` me-render children apa adanya, efeknya komponen terpisah yang me-render `null` | JS awal sudah sekitar 185 KB dari anggaran 200 KB, dan konten tidak boleh bergantung pada animasi | Gerak hero terlihat terlambat di perangkat nyata |
| D-31 | (bagian hero diganti oleh D-34) Beranda memakai arah A, "celah sebagai panggung", dengan urutan isi studi kasus dari arah B | User menyetujui rekomendasi. Dua reviewer terpisah menempatkan A di urutan pertama. Di B, chevron yang menutup menimpa H1 dan CTA. Di C, sisi kiri bukan chevron sehingga tidak bisa menjadi X, dan CTA tertutup di ponsel | User menilai beranda di P3-1 |
| D-30 | Semua judul memakai DM Sans 600 variabel, Syne dilepas walau tercantum di brand guideline | User menilai Syne 700/800 yang lebar dan berat bertabrakan dengan desain bersih ala Apple. DM Sans sudah menjadi font isi, jadi ada satu file font lebih sedikit dan kata ID yang panjang lebih muat di ponsel. Inter, Geist, dan Instrument Sans dibandingkan, tetapi menambah font tanpa beda yang berarti | Logo asli memakai huruf khusus (U1) |
| D-29 | Halaman 404 butuh JavaScript untuk tampil, dan path asing bertitik seperti `/foo.bar` memakai 404 bawaan Next | Next 16.5 mengirim dokumen kosong untuk `notFound()`. Status 404 dan judulnya tetap benar. `global-not-found` masih eksperimental | `global-not-found` stabil |
| D-28 | Header memakai `<nav>` biasa dan CTA `outline`. Focus ring di `CtaBand` putih | Tidak ada submenu, jadi NavigationMenu hanya menambah JS. CTA header selalu terlihat dan akan bersaing dengan tombol utama halaman. `link` tidak terlihat di atas `primary` | Navigasi butuh submenu |
| D-27 | Upstash wajib hanya di produksi Vercel, dan `env.ts` memaksanya. Produksi menolak `CLIENT_IP_SOURCE=none`, dan produksi Vercel hanya menerima `vercel`. Preview, lokal, dan server sendiri boleh memakai limiter memori | Memori tidak dibagi antar instance serverless, jadi batasnya tidak berlaku di sana. Preview tidak menerima trafik nyata | Server sendiri memakai lebih dari dua replika |
| D-26 | Locale dibaca lewat `next/root-params`, tanpa `setRequestLocale` | next-intl menandai `setRequestLocale` sebagai API lama. Satu tempat baca, dan halaman tidak bisa menjadi dinamis karena lupa memanggilnya | Tidak ada |
| D-25 | Skema layanan tanpa `problem` dan `deliverables`, studi kasus mendapat `diagram` | Sumber brand tidak memuat dua field itu, dan mewajibkannya mendorong agent mengarang | User menyediakan isinya |
| D-24 | `APP_ENV` sebagai satu-satunya penanda lingkungan | `NODE_ENV` sama di test dan produksi, dan `VERCEL_ENV` tidak ada di Docker | Tidak ada |
| D-23 | Tambah `remark-gfm`, `lucide-react`, `server-only`, Prettier, Redocly, dan paket bawaan shadcn | Dibutuhkan task tetapi belum tercantum | Tidak ada |
| D-22 | Fable hanya untuk P3-0, serta review P4 dan P7-1 | Diizinkan user. Empat titik ini paling menentukan hasil atau paling mahal bila salah: arah visual, scene 3D, keamanan form, dan audit akhir | Biaya atau hasilnya tidak sepadan |
| D-21 | Skill desain dibagi per tahap, bukan dimuat bersamaan | Beberapa saling bertentangan dan konteks sub-agent terbatas | Hasil terlihat tidak konsisten |
| D-20 | Tanpa fade-in per section, tanpa marquee, dan tanpa scroll vertikal yang dibelokkan ke horizontal | Tiga skill menyebutnya ciri template AI atau scroll-jacking. Horizontal tetap ada sebagai geser native | User memintanya kembali |
| D-19 | (diganti oleh D-34) Hero memakai dua chevron yang menutup menjadi X, bukan jaringan partikel | Jaringan titik dan garis adalah klise situs teknologi. Bentuk ini berasal dari nama XYN dan arti sinaps | Logo asli tersedia (U1) |
| D-18 | GitHub tidak memegang akses ke server produksi | Kebocoran di CI tidak menjadi kebocoran server | Deploy ke server lebih dari sekali seminggu |
| D-17 | Gerbang produksi di Vercel Deployment Checks, hanya `main`, tanpa branch staging | Berlaku juga untuk repo privat di GitHub Free. Preview sudah ada per pull request | Tim lebih dari tiga orang |
| D-16 | GA4 dengan banner persetujuan | Diminta di checklist brand 3.3 dan 3.10. Mati bila ID kosong | Tidak dipakai setelah tiga bulan |
| D-15 | Efek kursor kustom, typewriter, glitch, preloader, morphing, liquid shader, Lottie, dan Rive tidak dipakai | Bertentangan dengan desain tenang atau memperlambat pesan utama | User memintanya |
| D-14 | Scroll native, tanpa Lenis | ScrollTrigger bekerja di scroll native. Scroll buatan membawa risiko aksesibilitas dan input | Scrub terasa patah di perangkat nyata |
| D-13 | Tanpa drei | Hanya satu scene kecil | Butuh loader model atau kontrol |
| D-12 | CSP tanpa nonce | Nonce memaksa render dinamis. Lihat `SECURITY.md` | Ada login atau konten dari pengunjung |
| D-11 | Cloudflare hanya DNS dan Turnstile saat di Vercel | Tidak direkomendasikan Vercel dan mematikan Bot Protection miliknya | Pindah ke server sendiri |
| D-10 | Mock di proses yang sama dengan `Request`/`Response`, tanpa MSW | Satu jalur kode, tanpa server tambahan, bisa dibuild | Tidak ada |
| D-09 | Form tidak menerima lead di produksi selama masih mock | Lead asli akan hilang tanpa jejak | Backend siap |
| D-08 | REST dengan OpenAPI 3.1, bukan gRPC | Kontrak bisa dipakai Laravel maupun Go dan mudah diuji. Backend boleh gRPC di dalamnya | Tidak ada |
| D-07 | Generator `@hey-api/openapi-ts` | `openapi-typescript` 7 hanya mendukung TypeScript 5 | Versi 1.0 rilis |
| D-06 | TypeScript 6.0.3 | `typescript-eslint` belum mendukung 6.1 ke atas | Dukungan TypeScript 7 keluar |
| D-05 | Default bahasa ID, URL selalu berprefiks | Pasar utama Indonesia. URL eksplisit mudah di-cache dan baik untuk hreflang | Tidak ada |
| D-04 | Tema awal light, ikut sistem | Permintaan desain bersih ala Apple dan shadcn | Tidak ada |
| D-03 | Palet biru `#005FFF`, bukan hitam/cyan | Dokumen brand identity lebih rinci dan dipakai dokumen lain. Hitam/cyan hanya ada di `CLAUDE.md` brand | User menyatakan sebaliknya |
| D-02 | Harga tidak ditampilkan selain "mulai dari" di FAQ | Rate card bertanda internal | User ingin halaman harga |
| D-01 | Next.js satu aplikasi, bukan Astro atau monorepo | Sesuai keahlian dan stack XYN, bisa Vercel dan Docker, form dan BFF di satu tempat | Aplikasi kedua muncul |
