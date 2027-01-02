# Design system xynhub.com

Sumber tunggal untuk tampilan dan gerak. Skill desain hanya membantu eksekusi, bukan mengganti isi dokumen ini.

**Status: kerangka redesign (D-39).** Yang berlaku sekarang hanya brand, batas aksesibilitas, dan larangan di bawah. Bagian bertanda "ditentukan di R3-1" sengaja kosong. Jangan mengisinya dari `globals.css`, komponen, atau riwayat git, karena semuanya milik tampilan lama. Kebutuhan data dan perilaku tiap halaman ada di `docs/redesign/INVENTORY.md`.

Sampai R3-1 selesai, prototipe R2 memakai token sendiri di dalam foldernya.

## Brand yang tetap

| Hal | Ketentuan |
| --- | --- |
| Nama | XYN, kepanjangannya Extended Synaptic |
| Tagline | "Extend Your Limits." Tidak diterjemahkan dan tidak diubah |
| Warna brand | Biru `#005FFF`. Bukan hitam dan cyan (D-03) |
| Tema | Light dan dark. Awalnya light, mengikuti sistem, dan bisa diganti pengunjung (D-04) |
| Suara | Percaya diri tapi hangat, seperti tech lead senior yang juga teman. "Kami" dan "Anda". Manfaat sebelum teknologi. Tombol berisi kata kerja dan objek. Detailnya di `docs/CONTENT.md` |

Ditolak user dan tidak boleh muncul lagi:

- Bentuk dua chevron `> <`, di halaman mana pun (D-34).
- Syne tebal untuk judul (D-30).

## Batas aksesibilitas

Berlaku untuk semua arah visual, termasuk prototipe. Targetnya WCAG 2.2 AA.

| Hal | Batas |
| --- | --- |
| Kontras | Teks 4.5:1, teks besar 3:1, batas kontrol dan ikon bermakna 3:1. Di kedua tema dan semua state |
| `#005FFF` | 5.15:1 dengan putih, jadi boleh untuk teks. Di latar gelap periksa ulang, misalnya hanya 2.75:1 di `#2B2B2B` |
| Turunan biru brand | `#669FFF` hanya 2.64:1 di putih dan `#99BFFF` lebih rendah lagi. Keduanya tidak untuk teks di latar terang |
| Fokus | Selalu terlihat, minimal 3:1 terhadap sekitarnya, dan tidak tertutup elemen sticky |
| Target sentuh | Minimal 44 x 44px, kecuali link di dalam kalimat |
| Ukuran layar | Tanpa scroll horizontal halaman di 320px. Tetap terbaca dengan teks 200% |
| Bahasa | Teks Indonesia sekitar 15 sampai 25% lebih panjang, dan kata panjang mudah terpotong di judul besar. Uji setiap H1 dengan `id` di 320 dan 390 |
| Struktur | Satu H1 per halaman, level heading tidak melompat, HTML semantik |
| Form | Label selalu terlihat. Error berada di dekat field dan terhubung `aria-describedby` |
| Warna sebagai informasi | Tidak pernah menjadi satu-satunya penanda |
| Diagram | Selalu punya padanan teks yang setara |
| Tanpa JavaScript | Semua konten terbaca |

Batas gerak, apa pun gaya dan alat yang dipilih:

- Setiap animasi punya alasan: umpan balik, hubungan ruang, perubahan state, mencegah lompatan, atau menjelaskan.
- `prefers-reduced-motion` menghapus perpindahan, parallax, dan scrub. Isi dan urutannya tetap lengkap.
- H1 dan elemen LCP tidak menunggu JavaScript untuk terlihat. State awal tersembunyi dipasang oleh JavaScript, bukan CSS atau HTML.
- Animasi bisa diinterupsi dan tidak menahan input. Scroll tidak dibajak.
- Hover yang bergerak hanya pada `(hover: hover) and (pointer: fine)`.
- Apa pun yang bergerak otomatis lebih dari 5 detik punya tombol pause.

## Ciri AI slop yang dilarang

| Larangan | Gantinya |
| --- | --- |
| Label kecil, uppercase atau tidak, di atas judul | Judul yang jelas sendiri |
| Fade dan slide-up di setiap section | Konten langsung terlihat. Gerak hanya di momen yang punya alasan |
| Jaringan titik dan garis acak sebagai gambaran "teknologi" | Visual dari data nyata |
| Grid kartu seragam berisi ikon, judul, teks | Komposisi yang mengikuti isi |
| Kartu di dalam kartu, border ditambah bayangan lebar | Satu penanda batas saja |
| Nomor 01, 02, 03 pada hal yang bukan urutan | Nomor hanya untuk langkah yang memang berurutan |
| Deretan angka besar dengan label kecil | Angka di dalam kalimat, dengan konteksnya |
| Satu kata judul diberi warna, miring, atau gradien | Penekanan lewat ukuran dan bobot |
| Badge pill di hero | Fakta di kalimat |
| Gradien ungu, glow, blob, grid, atau noise sebagai latar | Latar dari token |
| Garis warna tebal di sisi kiri kartu | Spasi atau perbedaan permukaan |
| Font mono untuk memberi kesan teknis | Font mono hanya untuk kode |
| Metadata disambung titik tengah, tombol diakhiri `→` | Baris atau kolom terpisah, ikon hanya bila bermakna |
| Emoji atau karakter Unicode sebagai ikon | Ikon SVG dari satu set |
| Screenshot, dashboard, logo klien, atau foto tim palsu | Visual dari data nyata, atau kosongkan |

## Arah

Arah terpilih ada di D-41 di `docs/DECISIONS.md`. Rinciannya ditentukan di R3-1.

## Warna

Ditentukan di R3-1. Yang sudah pasti hanya biru brand di atas.

## Tipografi

Ditentukan di R3-1.

## Layout dan komposisi

Ditentukan di R3-1, termasuk grid, jarak, radius, dan kedalaman.

## Komponen

Ditentukan di R3-1. Komponen interaktif tetap memakai primitif Radix dari shadcn atau elemen bawaan browser, dan punya semua state yang relevan: default, hover, focus-visible, active, disabled, loading, error, dan empty.

## Gerak

Ditentukan di R3-1, termasuk durasi, easing, alat, dan momen per halaman. Batasnya sudah ada di atas.
