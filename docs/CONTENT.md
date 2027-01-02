# Konten

Copy sumber ada di `tmp-dir/brand_guidlines-main/` (checkout utama). Dokumen ini menentukan apa yang dipakai, di mana, dan apa yang tidak boleh dipublikasikan.

## Peta halaman

Semua URL berprefiks `/id` atau `/en`. Slug sama di kedua bahasa. `/` mengarah sesuai bahasa browser, default `id`.

| URL | Isi | Sumber |
| --- | --- | --- |
| `/` | Beranda | 02 §2.5 sampai 2.8, 03, 09 |
| `/services` | Enam layanan dan empat model kerja sama | 03 Ch. 06 dan 10 |
| `/services/[slug]` | Penjelasan, yang dikerjakan, teknologi, studi kasus terkait, FAQ terkait | 03 Ch. 06, 11 FAQ |
| `/work` | Enam studi kasus, filter industri | 09 |
| `/work/[slug]` | Masalah, solusi, stack, dampak | 09 |
| `/about` | Cerita, arti nama, visi, misi, nilai, founder | 01 §1.2 sampai 1.4, 03 Ch. 02 dan 09 |
| `/ecosystem` | Xyn Hub dan sub-brand, waitlist Xyn ERP dan Xyn POS | 04 |
| `/insights`, `/insights/[slug]` | Tiga artikel | 12 blog-starter-content |
| `/faq` | FAQ berkelompok | 11 faq |
| `/contact` | Form proyek, WhatsApp, email | 11 project-brief-template |
| `/legal/privacy`, `/legal/terms` | Dokumen hukum | 06 |

Slug layanan: `custom-software`, `it-consulting`, `developer-talent`, `cloud-infrastructure`, `product-design`, `maintenance-support`.

Slug studi kasus: `semi-erp-manufacturing`, `retail-pos`, `industrial-cmms`, `personal-finance-app`, `golang-grpc-platform`, `kubernetes-monitoring`.

Slug artikel: `startup-infrastructure-strategy`, `laravel-vs-golang`, `cost-of-bad-it-vendors`.

## Isi beranda

Daftar isi yang tersedia, menurut abjad. Ini bukan urutan atau susunan section. Isi boleh digabung, dipindah ke halaman lain, atau dilepas, selama pengunjung paham apa yang dikerjakan XYN, melihat bukti, dan bisa menghubungi.

| Isi | Ketentuan |
| --- | --- |
| Ajakan | 02 §2.8 |
| Cara kerja | Enam langkah berurutan: discovery, proposal, kickoff, pengembangan, serah terima, dukungan |
| FAQ | Lima pertanyaan pilihan, dengan jalan ke halaman penuh |
| Layanan | Enam layanan. Dua yang utama: software custom dan infrastruktur cloud |
| Mengapa XYN | Enam poin dari 02 §2.7, disertai bukti dari studi kasus bila ada |
| Pembuka | H1 "Perluas Batas Digital Anda." / "Extend Your Digital Limits.", CTA "Mulai Proyek Anda" dan "Lihat Portofolio". Subtitle: "Software house dan konsultan IT di Surakarta. Kami membangun software custom, menyiapkan infrastruktur, dan mencarikan developer untuk tim Anda." / "A software house and IT consultancy in Surakarta, Indonesia. We build custom software, set up infrastructure, and find developers for your team." Subtitle asli di 02 §2.5 memakai "end-to-end" dan "ekosistem" yang bisa dipakai perusahaan mana pun. User menyetujui versi ini di P3-0 |
| Studi kasus | Pilihan: semi-ERP, CMMS, Kubernetes, masing-masing dengan data diagram sistem dan peran founder |
| Teknologi | Dikelompokkan menurut fungsi: frontend, backend, data, infrastruktur, monitoring |

## Tempat penyimpanan

| Jenis | Lokasi |
| --- | --- |
| Teks antarmuka dan copy halaman | `messages/id.json`, `messages/en.json` |
| Layanan, studi kasus, artikel, FAQ, ekosistem | `src/server/mock/fixtures/*.json`, bentuknya mengikuti `openapi.yaml` |
| Dokumen hukum | `content/legal/{privacy,terms}.{id,en}.md` |
| Kontak dan URL situs | `src/config/site.ts` |

## Batas klaim

Sumber brand berisi hal yang internal, kedaluwarsa, atau belum terbukti. Aturan ini berlaku untuk semua halaman:

| Topik | Yang dipakai | Alasan |
| --- | --- | --- |
| Studi kasus | Ditulis sebagai pengalaman founder, dengan peran yang jelas | Sumbernya menyatakan proyek itu dari latar belakang founder |
| Nama klien tekstil (dua studi kasus di 09) | "Perusahaan tekstil" sampai ada izin (U2). Namanya juga tidak ditulis di repo, karena repo publik | Belum ada izin tertulis |
| Testimoni | Tidak ada section | Belum ada testimoni |
| Jumlah klien, "many of our clients", jumlah tim | Tidak dipakai | Tidak ada bukti |
| "24/7", "99.9% uptime", "10 juta pengguna" | Tidak dipakai | Tidak ada bukti atau SLA publik |
| Ukuran tim | Tidak diklaim besar. Founder ditampilkan jelas | Hanya founder yang tercatat |
| Harga | Hanya "mulai dari" yang ada di FAQ. Rate card tidak dipublikasikan | Rate card bertanda internal |
| Lama pengerjaan | Tidak ditulis angka per jenis proyek | FAQ dan rate card berbeda |
| Waktu respons | Balasan 24 jam hari kerja, proposal 48 jam setelah discovery call | Satu versi untuk semua halaman |
| Xyn ERP, Xyn POS, dan lainnya | "Direncanakan", tanpa tanggal dan harga | Estimasi rilis di sumber sudah lewat |
| Badan hukum | "XYN (Extended Synaptic)", tanpa PT | Belum tercatat berdiri |
| Media sosial | Hanya akun yang dikonfirmasi (U3) | Status sumber "Claim now" |
| Alamat | Surakarta, Jawa Tengah | Alamat lengkap tidak ada |
| Email | `info@xynhub.com` di semua halaman, form, dan dokumen hukum. `admin@xynhub.com` untuk akun dan urusan internal, tidak ditampilkan. Email perorangan berpola `nama@xynhub.com` | Dikonfirmasi user. `hello@` di sumber brand sudah usang |

Angka dampak di `09` boleh dipakai pada halaman studi kasusnya. Jangan digabung menjadi statistik perusahaan.

`05`, `10`, `12` selain artikel, dan `13` tidak untuk publik.

## Copy yang tidak terdengar seperti AI

- Copy brand boleh dipersingkat dan dibuat konkret, tanpa menambah fakta. Tagline "Extend Your Limits." dan tagline sub-brand di 04 tidak diubah.
- Hapus dari kedua bahasa: cutting-edge, world-class, seamless, empower, leverage, robust, "berkelas dunia", "terkini", "solusi inovatif", "transformasi digital" tanpa penjelasan.
- "Ekosistem" hanya untuk Xyn Hub, bukan untuk layanan.
- Hindari pola "bukan sekadar X, tetapi Y", judul dua potong "X. Y.", tiga kata sifat berderet, tanda pisah panjang, dan kalimat penutup puitis.
- Satu janji waktu respons per halaman.
- Uji tiap kalimat: bila bisa ditempel di situs software house lain tanpa diubah, tulis ulang dengan fakta XYN.

## Field yang tidak ada langsung di sumber

| Field | Cara mengisi |
| --- | --- |
| Layanan `description`, `activities` | Paragraf layanan di 03 Ch. 06, dipecah tanpa tambahan |
| Layanan `relatedCaseStudySlugs` | Studi kasus yang benar-benar memakai layanan itu. Boleh kosong |
| Studi kasus `summary` | Ringkasan masalah dan solusi dari 09 |
| Studi kasus `diagram` | Node dari daftar solusi di 09, dengan satu node sistem sebagai pusat. Garis ke pusat berarti "bagian dari". Garis lain hanya bila 09 menyebut relasinya, misalnya GitHub Actions ke Docker ke ArgoCD |
| Artikel `authorName` | "XYN" |
| Artikel `publishedAt`, `updatedAt` | Tanggal penulisan fixture, diganti tanggal rilis pada P7-3 |
| Artikel `excerpt` | Diringkas dari pembuka artikel |

Field lain yang tidak punya sumber dilaporkan ke user, bukan diisi. Jangan menambah masalah klien atau hasil serah per layanan, karena sumbernya tidak memuatnya.

## Terjemahan

- Enam studi kasus hanya punya bagian masalah dalam dua bahasa. Solusi dan dampak perlu diterjemahkan ke ID.
- Tiga artikel hanya berbahasa Inggris dan perlu versi ID. Kalimat seperti "clients across Indonesia" diganti sesuai batas klaim.
- Terjemahan ditulis alami, tidak kata per kata. Istilah teknis umum tetap Inggris.
- Privacy Policy ID lebih pendek dari EN. Jangan menambah isi hukum sendiri. Catat selisihnya untuk U4.
- Penulisan nama: "XYN" atau "XYN (Extended Synaptic)" untuk perusahaan, "Xyn Hub", "Xyn ERP" untuk ekosistem. "XynHub" adalah sebutan sehari-hari untuk perusahaan yang sama. Di teks situs tetap ditulis "Xyn Hub", dan ejaan "XynHub" masuk `alternateName` pada JSON-LD `Organization` (P3-7).
