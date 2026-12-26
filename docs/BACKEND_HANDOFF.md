# Serah terima backend

Panduan membangun backend untuk xynhub.com. Cukup baca dokumen ini dan `openapi.yaml`. Rujukan ke `docs/API.md` di file itu adalah catatan sisi website, dan aturan yang menyangkut backend sudah ada di sini. Skema, enum, dan batas panjang ada di `openapi.yaml` dan tidak diulang di sini.

Setiap bagian diberi tanda:

- **[Kontrak]** wajib. Mengubahnya merusak website.
- **[Saran]** boleh diganti selama kontrak tetap terpenuhi.
- **[Belum diputuskan]** tanyakan ke pemilik proyek. Daftarnya ada di bagian akhir.

## Gambaran

```text
Browser ── /api/leads, /api/waitlist ──> server Next.js ── Bearer token ──> backend /v1/*
```

- Backend hanya dipanggil server Next.js, tidak pernah oleh browser. CORS, cookie, dan sesi tidak diperlukan.
- Next.js sudah menangani Turnstile, honeypot, cek Origin, dan rate limit per pengunjung. Backend tetap memvalidasi semua input.
- Backend melayani 8 operasi baca konten dan 2 operasi tulis (`POST /leads`, `POST /waitlist-entries`).
- IP pengunjung tidak dikirim ke backend.
- Cara mengelola konten (panel admin atau cara lain) tidak diatur kontrak. **[Belum diputuskan]**

## Perilaku Next.js sebagai pemanggil

| Hal | Nilai | Akibat untuk backend |
| --- | --- | --- |
| Timeout per percobaan | 3 detik baca, 5 detik tulis | Kirim email di luar request |
| Retry | `GET` 2 kali, `POST` 1 kali dengan key yang sama. Hanya untuk error jaringan, timeout, 502, 503, 504 | `POST` yang sama bisa datang dua kali, juga saat yang pertama sudah tersimpan tetapi jawabannya terlambat |
| Circuit breaker | 5 percobaan gagal berurutan (jaringan, timeout, atau 5xx) menghentikan panggilan 30 detik. Retry ikut dihitung | Jangan memakai 5xx untuk kesalahan input |
| Cache halaman | Halaman dibuat saat build dan diperbarui paling cepat tiap 1 jam | Perubahan konten tidak langsung tampil. Trafik baca kecil, tetapi melonjak saat build |
| Redirect | Tidak diikuti | Jawab langsung, termasuk soal garis miring di akhir URL |
| Ukuran respons | Di atas 5 MB ditolak | |
| Status sukses | Hanya `200` untuk `GET` dan `201` untuk `POST` | `202` atau `204` dianggap error |
| Bentuk respons | Divalidasi terhadap skema. Field tambahan diabaikan | Satu field wajib yang hilang menggagalkan seluruh respons |

Bila backend gagal saat build, build website ikut gagal. Bila gagal saat pembaruan berkala, halaman terakhir tetap tampil.

## Aturan request dan response [Kontrak]

**Header**

- `X-Request-Id` dikirim pada setiap request. Kembalikan nilai yang sama di header respons, dan di `requestId` pada body error. Bila tidak ada, buat sendiri. Pakai ID ini di log.
- Sukses memakai `application/json`. Error memakai `application/problem+json`, termasuk error dari router, framework, dan 401.
- `ETag` dan `Cache-Control` pada `GET` disarankan, tidak wajib.

**Data**

- Sukses berbentuk `{ "data": ... }`. Daftar berhalaman ditambah `meta.nextCursor`.
- Daftar kosong ditulis `[]`, bukan `null`. Field nullable tetap dikirim sebagai `null`, tidak dihilangkan.
- Semua waktu adalah RFC 3339 dengan offset, misalnya `2026-01-31T09:00:00Z`.
- Panjang teks dihitung per code point Unicode, bukan byte atau unit UTF-16. Satu emoji sederhana dihitung satu.
- Semua teks konten adalah teks polos, kecuali `bodyMarkdown`. Jangan mengirim HTML atau Markdown di field lain.

**Konten**

- `locale` wajib di semua `GET`. Respons hanya berisi satu bahasa.
- Data yang belum diterjemahkan tidak muncul di daftar, dan detailnya `404`. Jangan mengganti dengan bahasa lain.
- Slug dan ID FAQ sama di kedua bahasa.
- Daftar berisi ringkasan, detail berisi semua field. Nilai field yang sama harus identik di keduanya.
- Urutan: artikel terbaru dulu menurut `publishedAt`. Lainnya memakai urutan tampil yang ditentukan pengelola.
- Artikel yang belum terbit tidak muncul di daftar, dan detailnya `404`. `publishedAt` di masa depan berarti belum terbit.
- `relatedCaseStudySlugs`, `relatedFaqIds`, dan `edges` pada diagram hanya menunjuk data yang ada di bahasa yang sama.

**Paginasi** (`/case-studies` dan `/articles`)

- `limit` 1 sampai 50, default 12. Di luar itu `422`, jangan dibulatkan diam-diam.
- `cursor` adalah teks bebas buatan backend, maksimal 200 karakter dan aman di URL. Cursor yang tidak bisa dibaca dijawab `422`.
- `nextCursor` bernilai `null` di halaman terakhir. Menyusuri semua halaman tidak boleh melewatkan atau mengulang item.
- Urutan harus pasti. Tiga artikel di data awal punya `publishedAt` yang sama, jadi cursor yang hanya memakai tanggal akan melewatkan artikel. Tambahkan kolom kedua sebagai penentu.
- `cursor` hanya berlaku untuk filter yang sama dengan halaman sebelumnya. Cursor kosong sama dengan tanpa cursor.
- Parameter query yang tidak dikenal diabaikan.
- Filter `industry` berlaku sebelum paginasi. Tanpa hasil berarti `200` dengan `[]`.

**Error**

| Status | `code` | Dipakai saat |
| --- | --- | --- |
| 401 | `unauthorized` | Token tidak ada atau salah |
| 404 | `not_found` | Slug atau path tidak ada |
| 409 | `idempotency_conflict` | Key dipakai ulang dengan body lain |
| 413 | `payload_too_large` | Body melewati batas |
| 422 | `validation_failed` | Query, header, body, atau JSON tidak valid |
| 429 | `rate_limited` | Sertakan `Retry-After` berupa detik, 1 sampai 86400 |
| 500 | `internal_error` | Kesalahan tak terduga, tanpa detail internal |
| 503 | `unavailable` | Dependensi mati |

- Pasangan status dan `code` harus persis seperti tabel. `404` tanpa body problem yang sah dianggap gangguan, bukan konten yang hilang.
- `type` memakai pola `/problems/<code>`. `title` dan `detail` tidak pernah ditampilkan ke pengunjung.
- `errors[].field` berisi nama field, nama query, atau `Idempotency-Key`. `errors[].code` memakai pola `^[a-z_]{1,40}$`, misalnya `invalid_format`. Yang tidak cocok dibuang Next.js, begitu juga nama yang bukan field atau query. JSON yang rusak boleh tanpa `errors`.
- Field tak dikenal disebut namanya di `errors[].field`.
- Query diperiksa sebelum slug dicari, jadi `locale` yang hilang dijawab `422` walau slug tidak ada.
- Slug yang tidak cocok dengan pola di skema dijawab `422`. Website tidak pernah mengirimnya.
- Metode yang tidak didukung dijawab `404 not_found`, karena `405` tidak ada di kontrak. `Content-Type` selain JSON pada `POST` dijawab `422`. Website tidak memicu keduanya.
- Jangan menggemakan nilai isian di error.

Contoh body `422`:

```json
{
  "type": "/problems/validation_failed",
  "title": "Request is invalid",
  "status": 422,
  "code": "validation_failed",
  "requestId": "0f2c5b0e-6c3b-4a55-9b0f-7f3f3f0a9d11",
  "errors": [{ "field": "email", "code": "invalid_format" }]
}
```

## Autentikasi token

**[Kontrak]** Setiap request membawa `Authorization: Bearer <token>`. Tanpa token atau token salah dijawab `401` sebelum input diperiksa. Token hanya boleh berisi ASCII yang bisa dicetak, tanpa spasi.

**[Saran]**

- Token acak minimal 32 byte, berbeda untuk preview dan produksi.
- Simpan hash SHA-256 token, lalu bandingkan dengan fungsi waktu konstan.
- Terima dua token aktif sekaligus. Rotasi: tambah token baru, ganti di Next.js dan deploy, lalu cabut yang lama.
- Jangan membatasi laju per IP dengan nilai kecil. Semua request datang dari server Next.js, jadi satu batas mengenai semua pengunjung.
- Endpoint health untuk pemantauan boleh ditambah di luar `/v1`, tanpa token dan tanpa data.

## Menerima lead dan waitlist

### Validasi [Kontrak]

- Field tak dikenal ditolak dengan `422`.
- Field opsional yang kosong tidak dikirim. Nilai `null` tidak valid, tetapi `company: ""` valid.
- Jangan memangkas spasi atau mengubah string kosong menjadi `null` sebelum validasi. Laravel melakukan keduanya secara bawaan.
- Jangan memakai aturan email yang lebih ketat dari `format: email`, misalnya cek DNS. Lead yang ditolak di sini hilang bagi pengunjung. Website lebih dulu memakai pola bawaan Zod: `a.b+c'd@x.co.id` diterima, sedangkan `Nama <a@b.com>`, `a@b`, dan alamat dengan huruf non-ASCII ditolak. Backend wajib menerima semua yang lolos di sana.
- Karakter NUL (`\u0000`) sah di JSON tetapi ditolak kolom teks PostgreSQL. Buang sebelum disimpan, jangan sampai menjadi `500`.
- Kontrak tidak menetapkan batas ukuran body. Next.js menerima paling besar 32 KB dari browser. **[Saran]** Pasang batas 64 KB.

### Idempotency [Kontrak]

`Idempotency-Key` wajib berupa UUID, tanpa membedakan huruf besar dan kecil. Key berlaku per endpoint selama 24 jam.

| Keadaan | Jawaban |
| --- | --- |
| Key baru | Simpan, jawab `201` dengan `id` dan `createdAt` |
| Key sama, body sama | `201` dengan `id` dan `createdAt` yang sama. Tidak ada data atau email baru |
| Key sama, body berbeda | `409`. Data pertama tidak berubah |
| Key sama datang bersamaan | Hanya satu data tersimpan, semua mendapat jawaban yang sama |
| Request sebelumnya ditolak `422` | Key belum terpakai, karena pengunjung memperbaiki isian dengan key yang sama |

Saat membandingkan body, **abaikan `consentedAt`** dan urutan field. Next.js membuat `consentedAt` baru pada setiap percobaan. Yang disimpan adalah nilai dari percobaan pertama.

**[Saran]** Hitung SHA-256 dari body tervalidasi tanpa `consentedAt`, dengan urutan field tetap. Dalam satu transaksi, sisipkan baris idempotency dengan unique constraint, simpan data, lalu antrekan notifikasi. Bila sisipan bentrok, baca baris yang ada dan bandingkan hash-nya. Baris yang lewat 24 jam dianggap tidak ada, walau belum dibersihkan.

### Waitlist ganda [Kontrak]

Email dan produk yang sama dengan key baru tetap dijawab `201`, agar orang lain tidak bisa mengetahui siapa yang sudah terdaftar. Karena itu `createdAt` di jawaban harus waktu request ini, dan `id` harus baru. ID lama bisa membocorkan waktu pendaftaran, misalnya pada UUIDv7.

**[Saran]** Simpan satu baris per email dan produk. Pertahankan `consented_at` pertama sebagai bukti persetujuan, dan perbarui `locale` ke pilihan terakhir. `id` dan `createdAt` untuk jawaban disimpan di tabel idempotency.

## Model data [Saran]

Contoh memakai PostgreSQL.

| Tabel | Kolom | Key dan index |
| --- | --- | --- |
| `services` | `slug`, `featured`, `technologies`, `position` | PK `slug` |
| `service_translations` | `slug`, `locale`, `title`, `summary`, `description`, `activities` | PK (`slug`, `locale`) |
| `service_case_studies`, `service_faqs` | `service_slug`, slug atau ID tujuan, `position` | PK gabungan, FK ke kedua sisi |
| `case_studies` | `slug`, `industry`, `period`, `cover`, `featured`, `technologies`, `position` | PK `slug`, index (`position`, `slug`), index (`industry`, `position`, `slug`) |
| `case_study_translations` | `slug`, `locale`, teks lainnya, `features`, `outcomes`, `diagram` | PK (`slug`, `locale`) |
| `articles` | `slug`, `author_name`, `published_at` (null berarti draf), `updated_at`, `position` | PK `slug`, index (`published_at` desc, `position`, `slug`) |
| `article_translations` | `slug`, `locale`, `title`, `excerpt`, `category`, `reading_minutes`, `body_markdown` | PK (`slug`, `locale`) |
| `faqs` + `faq_translations` | `id`, `category`, `position` + `locale`, `question`, `answer` | PK `id`, PK (`id`, `locale`) |
| `products` + `product_translations` | `slug`, `name`, `status`, `waitlist_open`, `position` + `locale`, `tagline`, `description` | PK `slug`, PK (`slug`, `locale`) |
| `leads` | `id` (UUID), field `LeadInput`, `consented_at`, `created_at`, `contract_signed_at` | PK `id`, index `created_at`, index `lower(email)` |
| `waitlist_entries` | `id` (UUID), `email`, `product`, `locale`, `consented_at`, `created_at` | PK `id`, unique (`lower(email)`, `product`) |
| `idempotency_keys` | `endpoint`, `key`, `body_hash`, `receipt_id`, `receipt_created_at`, `created_at` | PK (`endpoint`, `key`), index `created_at` |

- Daftar teks boleh berupa `text[]` atau `jsonb`. `cover` dan `diagram` cukup `jsonb`, karena selalu dibaca utuh.
- `diagram` disimpan per bahasa karena label node diterjemahkan.
- `cover.alt` hanya satu teks pada model ini. Pindahkan `cover` ke tabel terjemahan saat gambar pertama ditambahkan.
- `contract_signed_at` tidak ada di API dan harus bisa diisi orang yang mengelola lead. Tanpa itu, tugas retensi ikut menghapus lead yang sudah menjadi klien.
- `updated_at` artikel berarti perubahan isi yang terlihat pembaca. Jangan diisi otomatis oleh ORM saat impor atau saat posisi berubah.
- `waitlist.product` sama dengan `products.slug`, tetapi kontrak hanya menerima `xyn-erp` dan `xyn-pos`. Jangan izinkan `waitlist_open` untuk produk lain.
- `lead.service`, `waitlist.product`, `industry`, dan kategori FAQ adalah enum di kontrak. Menambah nilainya butuh perubahan `openapi.yaml` dan rilis website.
- Repo website bersifat publik. Nama klien asli tidak boleh muncul di `clientLabel` tanpa izin tertulis.

## Data awal

Konten yang tampil sekarang adalah data awal backend. Filenya ada di repo website, <https://github.com/ilramdhan/xynhub.com>, folder `src/server/mock/fixtures/`:

| File, masing-masing `.id.json` dan `.en.json` | Isi | Skema tiap item |
| --- | --- | --- |
| `services` | 6 | `Service` |
| `case-studies` | 6 | `CaseStudy` |
| `articles` | 3 | `Article` |
| `faqs` | 30 | `Faq` |
| `products` | 9 | `Product` |

Setiap file adalah array JSON yang sudah lolos skema, jadi tidak perlu dikonversi. Cara mengimpor:

1. Impor FAQ dan studi kasus sebelum layanan, karena layanan menunjuk keduanya.
2. Pasangkan item ID dan EN lewat `slug`, atau `id` untuk FAQ.
3. Isi `position` dari urutan di array. Urutan itu adalah urutan tampil dan sama di kedua bahasa.
4. Ambil kolom tabel utama dari salah satu file, karena nilainya sama. Kolom terjemahan diambil dari file masing-masing bahasa.
5. Pakai upsert agar impor bisa diulang selama persiapan. Setelah konten dikelola di backend, jangan impor lagi karena akan menimpa perubahan.

`publishedAt` dan `updatedAt` artikel masih tanggal sementara. Tim website menggantinya di fixture saat rilis, jadi impor produksi dilakukan setelah itu. Bila backend lebih dulu siap, isi tanggalnya langsung di backend. `cover` semuanya `null`. Tidak ada data lead atau waitlist untuk dipindahkan, karena mock tidak menyimpannya.

## Data pribadi

Dasarnya Kebijakan Privasi situs, yang mengacu ke UU PDP (UU 27/2022). Tanggal efektifnya belum ditetapkan dan isinya menunggu review hukum.

### Retensi

| Data | Lama simpan | Status |
| --- | --- | --- |
| Lead tanpa kontrak | 1 tahun | Tertulis di Kebijakan Privasi versi EN. Versi ID belum memuat bagian retensi |
| Data proyek klien | 5 tahun setelah proyek selesai | Tertulis di versi EN. Data proyek berada di luar API ini |
| Waitlist | - | **[Belum diputuskan]** Kebijakan menyebut data pemasaran disimpan sampai berhenti berlangganan, tetapi tidak menyebut waitlist |
| Baris idempotency | 24 jam | **[Kontrak]** untuk masa berlaku. Hapus setelahnya |
| Log aplikasi, backup, salinan email notifikasi | - | **[Belum diputuskan]** |

**[Saran]** Jalankan tugas harian yang menghapus lead dengan `created_at` lebih dari 1 tahun dan `contract_signed_at` kosong, serta baris idempotency yang lewat 24 jam. Catat jumlah yang dihapus, bukan isinya.

### Permintaan pemilik data

Kebijakan Privasi memberi hak akses, koreksi, penghapusan, pembatasan, portabilitas, dan keberatan. Permintaan masuk lewat hello@xynhub.com. API ini tidak punya endpoint untuk itu, jadi sediakan perintah internal atau fitur admin.

**[Saran]** Urutan penghapusan:

1. Pastikan peminta menguasai alamat email itu.
2. Cari di `leads` dan `waitlist_entries` tanpa membedakan huruf besar dan kecil.
3. Tahan data yang wajib disimpan menurut hukum, misalnya karena sudah ada kontrak. Versi EN menyebut pengecualian ini.
4. Hapus barisnya, job notifikasi yang belum terkirim, dan email notifikasi di kotak masuk.
5. Catat tanggal, tabel, dan ID baris yang dihapus, tanpa nama atau email. Bila backup dipulihkan, hapus lagi ID itu sebelum layanan dibuka. Simpan catatan ini selama backup tertua masih ada.

Perintah yang sama sebaiknya bisa mengekspor JSON untuk permintaan akses dan portabilitas.

### Log [Kontrak]

Jangan mencatat body, nama, email, telepon, pesan, atau token. Cukup request ID, route, status, durasi, dan `code`. Periksa juga log query database dan pelacak error.

## Notifikasi email

Website menjanjikan balasan dalam 24 jam pada hari kerja, jadi lead baru harus sampai ke orang yang membalas. Kontrak tidak mengatur caranya.

**[Saran]**

- Simpan lead dulu, lalu kirim email lewat antrean. Email yang gagal tidak boleh menggagalkan `201`.
- Antrekan dalam transaksi yang sama dengan penyimpanan lead, agar tidak ada lead tanpa notifikasi. Ulangi bila gagal, dan beri peringatan bila tetap gagal.
- Kirim hanya untuk lead baru, bukan replay.
- Pakai domain sendiri sebagai `From`, dan alamat pengunjung sebagai `Reply-To`.
- Tulis sebagai teks biasa. Nama dan pesan adalah input tak tepercaya, jadi jangan masuk ke HTML tanpa escape atau ke header tanpa membuang baris baru.
- Pasang SPF, DKIM, dan DMARC untuk domain pengirim.

**[Belum diputuskan]** Alamat penerima, penyedia email, email konfirmasi ke pengunjung, dan notifikasi waitlist.

## Laravel atau Go

Keduanya bisa memenuhi kontrak. Pilihannya dibuat di sesi backend.

| | Laravel | Go |
| --- | --- | --- |
| Panel admin | Tersedia sebagai paket, misalnya Filament | Dibuat sendiri atau memakai alat terpisah |
| Antrean, email, jadwal | Bawaan framework | Dirakit dari library |
| Migrasi dan validasi | Bawaan framework | Dirakit dari library, atau digenerate dari OpenAPI |
| Menjalankan | PHP-FPM atau Octane, worker, dan scheduler | Satu binary, memori lebih kecil |
| Yang perlu diwaspadai | Middleware `TrimStrings` dan `ConvertEmptyStringsToNull`, bentuk error bawaan `422`, field tak dikenal yang diabaikan | Slice kosong menjadi `null`, `len()` menghitung byte, field tak dikenal yang diabaikan `encoding/json` |

Beban baca kecil karena halaman di-cache, jadi kecepatan bukan pembeda utama. Laravel lebih cocok bila panel admin dan email dibutuhkan segera. Go lebih cocok bila konten jarang berubah dan layanan ingin seringan mungkin.

## Suite kontrak

Suite ada di branch `main` repo website, `src/server/api/contract.test.ts`. Butuh Node.js 22.13 ke atas dan pnpm. File env website tidak diperlukan.

```bash
pnpm install
CONTRACT_BASE_URL=http://localhost:8080/v1 CONTRACT_API_TOKEN=token-uji \
  pnpm vitest run src/server/api/contract.test.ts
```

Tanpa `CONTRACT_BASE_URL`, suite berjalan terhadap mock.

> **Jangan arahkan ke produksi.** Setiap kali berjalan, suite membuat sekitar 20 lead dan 10 entri waitlist beralamat `example.com`, termasuk notifikasinya. Suite menolak host `api.xynhub.com`, tetapi tidak mengenali alamat produksi lain. Pakai database uji dan matikan pengiriman email.

**Syarat data.** Suite tidak membandingkan isi dengan data awal. Yang dibutuhkan di setiap bahasa:

- minimal 1 layanan, 1 FAQ, dan 1 produk
- minimal 2 studi kasus dan 2 artikel terbit
- teks yang berbeda antara ID dan EN
- tidak ada slug `contract-test-missing-slug`
- konten tidak berubah selama suite berjalan

Data awal memenuhi semuanya, tetapi dua pemeriksaan baru berarti dengan data tambahan: urutan artikel butuh minimal 2 tanggal terbit yang berbeda, dan `limit` default 12 butuh lebih dari 12 item. Tambahkan data uji untuk keduanya. Rate limit di lingkungan uji harus mengizinkan ratusan request dalam beberapa detik.

**Yang tidak diuji.** Periksa sendiri di backend:

- `401` hanya diuji pada mode URL. Mock tidak memeriksa token, jadi test itu dilewati dan tampil sebagai `skipped`.
- Kedaluwarsa key setelah 24 jam.
- `413`, `429` dengan `Retry-After`, `500`, dan `503`.
- Data yang hanya ada dalam satu bahasa, artikel draf, dan referensi antar konten.
- Isi database: `consentedAt` pertama yang tersimpan, waitlist tanpa duplikat, retensi, penghapusan, email, dan log.

## Urutan pindah dari mock

Website memakai mock selama `API_BASE_URL` kosong. Di produksi, form dalam mode mock menjawab `503` dan menampilkan WhatsApp serta email, jadi tidak ada lead yang tampak terkirim padahal hilang.

1. Bangun backend, impor data awal, dan jalankan suite kontrak di lokal sampai lulus.
2. Deploy ke lingkungan uji dengan HTTPS dan token sendiri. Jalankan suite lagi, lalu periksa daftar "yang tidak diuji".
3. Di preview website, isi `API_BASE_URL` (termasuk `/v1`, tanpa query) dan `API_TOKEN`, lalu **build ulang**. Halaman dibuat saat build, jadi mengganti env tanpa build masih menyajikan data mock. Nilai saat build dan runtime harus sama.
4. Periksa halaman dalam ID dan EN, kirim kedua form, dan pastikan data serta notifikasi masuk.
5. Siapkan produksi: impor konten, aktifkan backup dan uji pemulihannya, tugas retensi, peringatan untuk 5xx dan antrean gagal, serta token produksi.
6. Isi env produksi website, pastikan `ALLOW_MOCK_WRITES` tidak ada, lalu build dan deploy.
7. Kirim satu lead uji lewat form produksi, pastikan notifikasinya sampai, lalu hapus lead itu.

Untuk mundur, kosongkan `API_BASE_URL` lalu build ulang. Konten kembali ke data mock dan form kembali menampilkan WhatsApp dan email. Lead yang sudah tersimpan tetap di backend. Website tidak pernah pindah ke mock dengan sendirinya.

## Mengubah kontrak

`openapi.yaml` di repo website adalah sumber kebenaran, dan diubah lebih dulu sebelum kode di kedua sisi. Field opsional baru menaikkan versi minor. Menghapus field atau mengubah maknanya butuh `/v2`.

## Belum diputuskan

| Hal | Dibutuhkan sebelum |
| --- | --- |
| Laravel atau Go | Mulai |
| Hosting, database, dan lokasi data | Mulai |
| Cara mengelola konten dan lead, termasuk menandai lead yang berkontrak, dan siapa yang mendapat akses | Mulai |
| Apakah domain `api.xynhub.com` dipakai. Di kontrak statusnya masih rencana | Deploy |
| Penerima dan penyedia email, email konfirmasi, notifikasi waitlist | Form aktif di produksi |
| Retensi waitlist, log, backup, email, dan lead yang berkontrak, serta cara berhenti dari waitlist | Form aktif di produksi |
| Tanggal efektif dan review hukum Kebijakan Privasi | Form aktif di produksi |
| Jawaban `POST /waitlist-entries` saat `waitlistOpen` bernilai `false`. Kontrak belum mengaturnya. Sementara terima dengan `201` | Waitlist pertama ditutup |
| Host gambar. Website belum mengizinkan host luar | Gambar pertama ditambahkan |
