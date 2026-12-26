# Design system xynhub.com

Sumber tunggal untuk tampilan dan gerak. Skill desain hanya membantu eksekusi, bukan mengganti isi dokumen ini.

## Arah

Tenang, presisi, dan banyak ruang kosong. Dari Apple diambil hierarki tipografi, satu ide per layar, dan respons langsung saat disentuh. Dari shadcn diambil komponen netral dengan border tipis. Identitas XYN datang dari biru `#005FFF` dan satu motif. Tipografinya sengaja tenang, supaya bentuk di hero yang berbicara.

### Motif: celah sinaps

Sinaps adalah celah kecil tempat sinyal menyeberang. Huruf X terbentuk dari dua chevron, `>` dan `<`, yang bertemu di ujungnya. Motif XYN menggabungkan keduanya: **dua bentuk yang berhadapan, sebuah celah, dan sinyal yang menyambungkannya.** Kiri mewakili bisnis, kanan teknologi.

| Tempat | Wujud motif |
| --- | --- |
| Hero beranda | Dua chevron 3D menutup celah menjadi X. Satu-satunya tempat motif tampil besar |
| Studi kasus | Diagram modul sistem, garisnya tersambung melewati celah |
| Tentang | Diagram arti nama |
| Tempat lain | Tidak ada. Jangan dijadikan pola latar, bullet, atau pemisah |

Motif ini bukan logo. Saat logo asli tersedia (U1), cocokkan bentuknya dan minta user menilai ulang.

Keberanian desain dihabiskan di hero dan di `CtaBand` berlatar biru penuh. Selebihnya sengaja tenang.

### Komposisi beranda

Arah "celah sebagai panggung", dipilih di P3-0 (D-31). Acuan untuk P3-1:

| Bagian | Komposisi |
| --- | --- |
| Hero | Teks rata kiri di atas. Di bawahnya panggung selebar viewport berisi dua chevron yang terpotong tepi layar, celah di tengah, dan tiga butir sinyal. Teks dan bentuk tidak pernah berbagi ruang. H1 dan kedua CTA terlihat tanpa scroll di 1440x900 dan 390x844 |
| Chevron | Lengannya memanjang melewati tepi layar, supaya ujung luarnya tidak terlihat saat celah menutup. Susunan sempit dipakai di bawah 1024px, karena susunan lebar terpotong menjadi dua segitiga di tablet |
| Layanan | Dua layanan utama sebagai panel `surface` dengan lebar 7 banding 5, masing-masing dengan satu studi kasus dan peran founder. Daftar aktivitas hanya ada di halaman detail. Empat layanan lain berupa baris teks |
| Studi kasus | Latar `surface`. Urutan slide: judul, konteks dan peran founder, ringkasan, diagram, lalu paling banyak dua kalimat dampak. Slide berikutnya mengintip |
| Diagram | Modul di kiri, sistem di kanan, garis `link` mengipas melewati celah. Relasi antarmodul memakai garis `foreground` berpanah. Di layar sempit modul ditumpuk di atas sistem |

### Ciri AI slop yang dilarang

Ditemukan oleh skill desain dan berlaku di semua halaman:

| Larangan | Gantinya |
| --- | --- |
| Label kecil, uppercase atau tidak, di atas judul | Judul yang jelas sendiri |
| Fade dan slide-up di setiap section | Konten langsung terlihat. Gerak hanya di momen yang terdaftar |
| Jaringan titik dan garis acak sebagai gambaran "teknologi" | Motif celah sinaps |
| Grid kartu seragam berisi ikon, judul, teks | Daftar, tabel, pasangan besar-kecil, atau diagram |
| Kartu di dalam kartu, border ditambah bayangan lebar | Satu penanda batas saja |
| Nomor 01, 02, 03 pada hal yang bukan urutan | Nomor hanya di "Cara kerja" |
| Deretan angka besar dengan label kecil | Angka di dalam kalimat studi kasus |
| Satu kata judul diberi warna, miring, atau gradien | Penekanan lewat ukuran dan bobot |
| Badge pill di hero | Fakta di subtitle |
| Gradien ungu, glow, blob, grid, atau noise sebagai latar | Latar polos dari token |
| Garis warna tebal di sisi kiri kartu | Spasi atau `surface` |
| Font mono untuk memberi kesan teknis | Space Mono hanya untuk kode |
| Metadata disambung titik tengah, tombol diakhiri `→` | Baris atau kolom terpisah, ikon hanya bila bermakna |
| Emoji atau karakter Unicode sebagai ikon | lucide-react |
| Screenshot, dashboard, logo klien, atau foto tim palsu | Diagram dari data nyata, atau kosongkan |

## Warna

Palet brand hanya lima warna. Baris bertanda * adalah turunan untuk memenuhi kontras WCAG AA.

| Token | Light | Dark | Pemakaian |
| --- | --- | --- | --- |
| `background` | `#FFFFFF` | `#2B2B2B` | Latar halaman |
| `surface` | `#F5F8FF`* | `#363636`* | Kartu dan section selang-seling |
| `foreground` | `#2B2B2B` | `#FFFFFF` | Teks utama |
| `muted-foreground` | `#5C6270`* | `#B8BDC7`* | Teks sekunder |
| `primary` | `#005FFF` | `#005FFF` | Tombol utama, teks putih di atasnya |
| `primary-hover` | `#0050D6`* | `#0050D6`* | Hover tombol utama |
| `link` | `#005FFF` | `#669FFF` | Link, ikon aktif, focus ring |
| `brand-tint` | `#99BFFF` | `#99BFFF` | Dekorasi, tag dengan teks `#2B2B2B` |
| `hover` | `#E8F0FF`* | `#454545`* | Latar item menu dan tombol ghost saat hover |
| `border` | `#E3E8F2`* | `#4A4A4A`* | Garis dekoratif |
| `input-border` | `#7D8594`* | `#8F96A3`* | Batas field, kontras minimal 3:1 |
| `destructive` | `#C62828`* | `#FF9A93`* | Pesan error |

Pemetaan ke variabel shadcn. Semua nilai di kanan adalah token di atas:

| Variabel shadcn | Token |
| --- | --- |
| `background`, `foreground` | sama |
| `card`, `popover`, `secondary`, `muted` | `surface` |
| `card-foreground`, `popover-foreground`, `secondary-foreground`, `accent-foreground` | `foreground` |
| `muted-foreground`, `border`, `destructive` | sama |
| `primary` / `primary-foreground` | `primary` / putih |
| `accent` | `hover`. Di shadcn, `accent` berarti latar hover, bukan warna aksen brand |
| `input` | `input-border` |
| `ring` | `link` |
| `radius` | 8px |

Variabel `chart-*` dan `sidebar-*` dihapus. `surface`, `link`, `primary-hover`, dan `brand-tint` ditambahkan sebagai token sendiri.

Kontras terukur:

| Pasangan | Rasio | Boleh untuk teks |
| --- | --- | --- |
| Putih di `#005FFF` | 5.15 | Ya |
| `#005FFF` di putih / `#F5F8FF` | 5.15 / 4.84 | Ya |
| `#669FFF` di putih | 2.64 | **Tidak**, dekorasi saja |
| `#005FFF` di `#2B2B2B` | 2.75 | **Tidak**, pakai `link` |
| `#669FFF` di `#2B2B2B` / `#363636` | 5.37 / 4.59 | Ya |
| Muted di latar / surface, light | 6.11 / 5.75 | Ya |
| Muted di latar / surface, dark | 7.51 / 6.41 | Ya |
| `#2B2B2B` di `#99BFFF` | 7.59 | Ya |
| `foreground` di `hover`, light / dark | 12.37 / 9.59 | Ya |
| Muted di `hover`, light / dark | 5.34 / 5.09 | Ya |
| `link` di `hover`, light / dark | 4.49 / 3.64 | Tidak, pakai `foreground` |

Light adalah tema awal. Tema mengikuti sistem dan bisa diganti user.

Token ditulis sekali di `src/app/globals.css` memakai nama variabel shadcn dan `@theme inline`. Kode komponen memakai utility seperti `bg-surface`, tidak pernah hex. Pengecualian: warna di scene 3D dibaca dari variabel CSS saat inisialisasi dan saat tema berubah.

## Tipografi

Dimuat lewat `next/font/google`, jadi file font dilayani dari domain sendiri.

| Gaya | Font | Ukuran | Line height | Tracking |
| --- | --- | --- | --- | --- |
| `display` (H1) | DM Sans 600 | `clamp(2.5rem, 1.6rem + 3.6vw, 4.5rem)` | 1.05 | -0.02em |
| `heading` (H2) | DM Sans 600 | `clamp(1.875rem, 1.4rem + 1.9vw, 2.5rem)` | 1.15 | -0.015em |
| `title` (H3) | DM Sans 600 | `clamp(1.25rem, 1.15rem + 0.5vw, 1.5rem)` | 1.25 | -0.01em |
| `lead` | DM Sans 400 | `clamp(1.0625rem, 1rem + 0.3vw, 1.25rem)` | 1.55 | 0 |
| `body` | DM Sans 400 | 1rem | 1.65 | 0 |
| `small` | DM Sans 400/500 | 0.875rem | 1.5 | 0 |
| `code` | Space Mono 400 | 0.875rem | 1.6 | 0 |

- Satu keluarga font untuk judul dan isi. Hierarki datang dari ukuran, tracking, dan ruang, bukan dari font kedua atau bobot berat. Bobot 600 hanya untuk judul, dan tidak ada yang lebih tebal.
- DM Sans dimuat sebagai font variabel dengan sumbu `opsz`, jadi judul otomatis memakai potongan untuk ukuran besar yang sudah lebih rapat. Jangan menambah tracking negatif di luar tabel.
- Lebar paragraf maksimal `65ch`. Judul memakai `text-balance`, paragraf `text-pretty`.
- Satu H1 per halaman, level heading tidak melompat.
- Space Mono hanya untuk kode. Nama teknologi memakai DM Sans.
- Angka dalam tabel memakai `tabular-nums`.
- Teks Indonesia sekitar 15 sampai 25% lebih panjang. Selalu uji layout dengan `id`.

## Layout

| Hal | Nilai |
| --- | --- |
| Container | Maks 1200px, gutter 20px (mobile), 32px (≥768), 40px (≥1024) |
| Grid | 12 kolom ≥1024, 6 kolom ≥768, 1 kolom di bawahnya. Gap 24px |
| Skala jarak | 4, 8, 12, 16, 24, 32, 48, 64, 96, 128 |
| Jarak antar section | `clamp(4rem, 2.5rem + 6vw, 8rem)` atas dan bawah |
| Radius | 8px kontrol, 16px kartu dan media, penuh hanya untuk avatar dan titik |
| Bayangan | Hanya overlay: menu, dialog. Kartu memakai border atau surface |
| Header | 64px, sticky. Latar polos di puncak halaman. Setelah konten lewat di bawahnya: latar 85% dan blur 16px. Solid bila `prefers-reduced-transparency` |
| Target sentuh | Minimal 44 x 44px |

Semua section memakai komponen `Section` dan `Container`. Halaman tidak menulis padding section atau lebar maksimum sendiri. Mulai dari 390px lalu ke atas.

Teks rata kiri. Variasikan komposisi: dua section berurutan tidak memakai struktur yang sama. Jarak di atas judul lebih besar daripada di bawahnya.

Permukaan bawaan browser ikut ditata dari token: seleksi teks, caret, focus ring, garis bawah link, `accent-color`, dan `color-scheme`.

## Komponen

| Komponen | Asal | Aturan |
| --- | --- | --- |
| Button | shadcn | Varian `default`, `outline`, `ghost`, `link`. Tinggi 44px, `lg` 52px. Batas `outline` memakai `input-border`. Satu `default` per area pandang. CTA di header sticky memakai `outline`, karena header selalu ikut terlihat |
| Card | shadcn | `surface` tanpa border, atau latar dengan border. Tidak keduanya, tidak bersarang |
| FAQ | `<details>` bawaan | D-33. Garis pemisah tipis, ikon chevron berputar saat terbuka |
| Sheet, DropdownMenu, NavigationMenu | shadcn | Menu mobile, bahasa, navigasi. NavigationMenu hanya bila ada submenu, daftar link biasa memakai `<nav>` dan `<ul>`. Latar di belakang Sheet: `background` 80% |
| Input, Textarea, Select, Checkbox, Field | shadcn | Label selalu terlihat. Error di bawah field dan terhubung `aria-describedby` |
| Skeleton, Sonner | shadcn | Skeleton untuk loading, toast hanya untuk hasil aksi |
| Section, Container, PageHeader, CaseStudyCard | Milik sendiri | Dipakai semua halaman |
| CtaBand | Milik sendiri | Latar `primary` penuh, semua teks putih, judul `display` mulai 768px dan `heading` di bawahnya karena kata ID terpotong di ponsel, tombol putih dengan teks `primary`. Focus ring di dalamnya putih, karena `link` tidak terlihat di atas `primary` |
| SystemDiagram | Milik sendiri | SVG dari data `diagram`. Garis hanya untuk relasi yang ada di data. Daftar teks yang setara selalu ada |
| Ikon | lucide-react | Stroke 1.75, ukuran 20 atau 24. Logo teknologi memakai SVG resmi |

Studi kasus tanpa screenshot memakai diagram modul sistem dari datanya. Jangan membuat screenshot aplikasi palsu.

State yang wajib ada: default, hover, focus-visible, active, disabled, loading, error, dan empty bila relevan. Focus ring 2px warna `link`, offset 2px.

## Gerak

Setiap animasi harus bisa menjawab "kenapa ini bergerak?" dengan salah satu: umpan balik, hubungan ruang, perubahan state, mencegah lompatan, atau menjelaskan. "Terlihat keren" bukan jawaban. Bila ragu, hapus.

### Token

| Token | Nilai | Untuk |
| --- | --- | --- |
| `duration-press` | 120ms | Tekan |
| `duration-fast` | 160ms | Hover, tooltip, semua gerak keluar |
| `duration-base` | 220ms | Dropdown, accordion, perubahan state |
| `duration-sheet` | 350ms | Menu mobile |
| `duration-story` | 700ms | Hanya momen terdaftar |
| `ease-out` | `cubic-bezier(0.23, 1, 0.32, 1)` | Masuk dan keluar |
| `ease-in-out` | `cubic-bezier(0.77, 0, 0.175, 1)` | Berpindah di layar |
| `ease-drawer` | `cubic-bezier(0.32, 0.72, 0, 1)` | Menu mobile |

UI biasa selalu di bawah 300ms. Tidak ada `ease-in`, `transition-all`, `scale(0)`, bounce, atau overshoot. Stagger 30 sampai 80ms.

### Pembagian teknologi

| Teknologi | Dipakai untuk |
| --- | --- |
| CSS | Hover, press, focus, accordion, sheet, skeleton, sticky |
| GSAP + ScrollTrigger + SplitText | Hero, "Cara kerja", garis diagram, kartu bertumpuk |
| `<ViewTransition>` React | Transisi halaman dan kartu ke detail |
| three + React Three Fiber | Hanya hero beranda |

Tidak memakai Lenis, Motion, Lottie, Rive, atau drei. Scroll tetap native. Alasannya di `docs/DECISIONS.md`.

### Momen

Beranda punya dua. Halaman lain paling banyak satu.

| Halaman | Momen | Yang dijelaskan |
| --- | --- | --- |
| Beranda, hero | 3D dan scrub: dua chevron menutup celah menjadi X, sinyal menyeberang | Bisnis tersambung dengan teknologi |
| Beranda, "Cara kerja" | Sticky ≥1024px: daftar langkah tetap, detail bergerak dan langkah aktif ditandai | Posisi pengunjung dalam proses |
| Detail studi kasus | Garis diagram tergambar satu kali saat terlihat | Modul mana terhubung ke mana |
| Tentang | Diagram arti nama tergambar satu kali | Extended + Synaptic |
| Ekosistem | Kartu bertumpuk saat di-scroll | Produk berada di bawah satu payung |
| Artikel | Garis progres baca 2px | Posisi baca |

### Interaksi kecil

| Efek | Aturan |
| --- | --- |
| Judul beranda | SplitText per baris, naik 12px sekali saat dimuat. Teks tidak pernah tersembunyi |
| Tombol | Hover mengubah warna, tekan skala 0.97 |
| Kartu berupa link | Diagram atau gambar zoom 1.02. Kartu bukan link tidak bereaksi |
| Link | Garis bawah tipis menjadi tegas |
| Tombol magnetik | Hanya di `CtaBand`, geser maks 6px dengan peredaman |
| Studi kasus di beranda | Geser horizontal native dengan scroll-snap dan tombol. Scroll vertikal tidak dibajak |
| Transisi halaman | Crossfade 200ms, header diam. Kartu studi kasus berubah menjadi header detail |
| Accordion dan FAQ | Tinggi terukur, 220ms buka, 160ms tutup. Tanpa dukungan `::details-content`, FAQ terbuka langsung |
| Toggle | Tema, bahasa. Ikon menu tidak berubah, karena Sheet menutupinya dan punya tombol tutup sendiri |
| Dropdown | Muncul dari tombol pemicunya |
| Skeleton, spinner | Kirim form dan data yang dimuat |
| Parallax | Hanya kedalaman scene hero terhadap pointer, serta cover studi kasus bila U8 tersedia. Tidak pada teks |

Hover bergerak hanya pada `(hover: hover) and (pointer: fine)`.

Sengaja tidak dipakai:

| Efek | Alasan |
| --- | --- |
| Fade-in berulang per section, marquee logo teknologi | Ciri template yang paling umum. Teknologi tampil sebagai daftar menurut fungsinya |
| Scroll vertikal yang dibelokkan menjadi horizontal | Mengambil kendali dari pengunjung |
| Kursor kustom, ripple | Mengganggu kebiasaan pointer |
| Typewriter, scramble, glitch | Menunda pesan dan buruk untuk pembaca layar |
| Preloader | Menahan LCP. 3D dimuat di belakang poster |
| SVG morphing, liquid shader, Lottie, Rive | Menambah bobot tanpa isi yang butuh |

### Scene hero

- Dua chevron ekstrusi tebal bertepi halus, saling berhadapan pada ujungnya. Kiri warna `foreground`, kanan `primary`. Material matte, satu cahaya utama dan satu cahaya lembut, bayangan dihitung di shader sederhana atau tidak ada.
- Keadaan awal: ada celah yang jelas. Paling banyak 200 butir sinyal (`InstancedMesh`) bergerak dari kiri dan sebagian menyeberang.
- Celah menutup hingga membentuk X, lalu satu pulsa melewatinya. Keduanya selesai paling lambat pada 70% scroll hero, karena setelah itu titik tengah X lewat di bawah header. Scroll balik mengembalikannya.
- Pointer menggeser kamera maks 3 derajat dengan peredaman.
- Anggaran: DPR maks 1.75, 60fps di laptop, 30fps di ponsel menengah. Tanpa post-processing, tekstur, atau model eksternal.
- Render berhenti saat canvas di luar viewport atau tab tersembunyi. Tombol pause tersedia.
- Canvas `aria-hidden`. Makna sudah ada di teks.

Poster SVG statis dengan bentuk yang sama tampil lebih dulu, dan tetap dipakai bila: reduced motion, `Save-Data`, WebGL tidak ada, context hilang, atau chunk gagal dimuat. Three dimuat dinamis setelah halaman idle, hanya di beranda.

### Aturan wajib

- Semua GSAP lewat `useGSAP` dengan scope, di dalam `gsap.matchMedia()`.
- Reduced motion: tanpa scrub, parallax, split, tumpukan, dan 3D. Garis diagram langsung lengkap. Crossfade dan perubahan warna tetap ada.
- Animasi hanya `transform` dan `opacity`, kecuali `stroke-dashoffset` dan tinggi accordion.
- State awal tersembunyi dipasang oleh JavaScript, bukan CSS atau HTML, agar konten muncul bila script gagal.
- H1 dan elemen LCP tidak boleh menunggu JavaScript untuk terlihat. Split text beranda hanya menggeser baris, tidak menyembunyikannya.
- Fokus keyboard ke elemen di area sticky atau horizontal harus membawanya ke layar.
- Apa pun yang bergerak otomatis lebih dari 5 detik punya tombol pause.

## Suara

Percaya diri tapi hangat, seperti tech lead senior yang juga teman. Pakai "kami" dan "Anda". Sebut manfaat sebelum teknologi. Tombol berisi kata kerja dan objek: "Mulai Proyek Anda", bukan "Selengkapnya". Detail copy dan klaim yang boleh dipakai ada di `docs/CONTENT.md`.

## Definisi konsisten

Halaman baru dianggap sesuai bila memakai `PageHeader`, `Section`, `Container`, dan `CtaBand`, tidak menambah token atau varian, dan lolos pemeriksaan UI di `docs/WORKFLOW.md`. Kebutuhan varian baru diputuskan di dokumen ini dulu, baru di kode.
