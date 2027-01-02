# Inventaris perilaku dan data

Jembatan antara situs versi pertama (commit `36b5ebb`) dan redesign. Isinya hanya data, perilaku, dan kontrak yang terbukti di kode. Dokumen ini sengaja tidak menjelaskan tampilan lama.

**Semua daftar isi halaman tidak berurutan.** Isinya disusun menurut abjad. Urutan, pengelompokan, dan penekanannya ditentukan oleh DESIGN.md dan task Anda. Ini berlaku juga untuk apa yang digabung atau dipisah.

Cara membaca:

- Key `messages` ditulis lengkap dengan namespace. `{a,b}` berarti salah satu, `*` berarti semua key di bawahnya.
- `featured` adalah penanda dari data, bukan perintah untuk menonjolkan sesuatu.
- Urutan yang dituntut test non-visual selalu ditulis sebagai kewajiban. Selain itu, urutan di dokumen ini tidak berarti apa-apa.
- "Wajib" berarti perilaku itu harus tetap ada. "Boleh diganti" berarti hanya mengikuti tampilan lama.
- Key, field, dan id yang tidak dipakai lagi boleh dilepas oleh R7-2. Key baru selalu dibuat di `id.json` dan `en.json` sekaligus.

## 1. Rute

`[locale]` adalah `id` atau `en`. Semua rute halaman berada di `src/app/[locale]/`.

| Rute | `revalidate` | `dynamicParams` | `generateStaticParams` |
| --- | --- | --- | --- |
| `/`, `/services`, `/work`, `/about`, `/ecosystem`, `/insights`, `/faq`, `/contact` | 3600 | `false` | Dari layout: kedua locale |
| `/services/[slug]` | 3600 | tidak diset | `getServices(locale)` |
| `/work/[slug]` | 3600 | tidak diset | `getCaseStudies(locale)`, halaman pertama API |
| `/insights/[slug]` | 3600 | tidak diset | `getArticles(locale)`, halaman pertama API |
| `/legal/[doc]` | tidak diset, dibaca saat build | `false` | `legalNav`: `privacy`, `terms` |
| `/dev/ui`, `/dev/motion` | tidak diset, dinamis karena `connection()` | `false` | Dari layout |
| `/[...rest]` | tidak diset, dinamis | tidak diset | tidak ada |
| `/[locale]/opengraph-image` | tidak diset, statis | `false` | Kedua locale |

- `dynamicParams = false` dipasang di tiap halaman tanpa slug, **bukan** di layout. Tanpa itu locale asing seperti `/foo.bar` menjadi 404 yang di-cache. Bila dipasang di layout, slug baru yang terbit setelah build ikut ditolak.
- Detail sengaja tanpa `dynamicParams = false`, supaya slug baru tetap tampil. Slug yang tidak ada memanggil `notFound()` dan menjawab status 404.
- Jangan membaca `cookies()`, `headers()`, atau `searchParams` di Server Component halaman. Halaman akan menjadi dinamis. Query `?service=` dan `?industry=` dibaca di browser.
- Tidak ada `loading.tsx` atau `template.tsx`.

## 2. Bagian bersama

### 2.1 Root layout (`src/app/[locale]/layout.tsx`)

| Hal | Kontrak |
| --- | --- |
| Locale | `hasLocale` diperiksa, selain itu `notFound()`. `<html lang={locale} suppressHydrationWarning>` |
| Provider i18n | `NextIntlClientProvider` hanya menerima namespace `common`, `layout`, dan `errors`. Copy halaman tidak dikirim ke client |
| Provider tema | `ThemeProvider` dari `next-themes`: `attribute="class"`, `enableColorScheme={false}`, `disableTransitionOnChange`. `color-scheme` diatur di CSS |
| Metadata dasar | `metadataBase` dari `env.SITE_URL`, `title: "XYN"`, `robots` `noindex, nofollow` bila `APP_ENV` bukan `production` |
| Font | `fontVariables` dari `src/app/fonts.ts` dipasang di `<html>`. `globals.css` membacanya dari elemen akar. Juga dipakai `global-error.tsx` |
| Skip link | Elemen fokus pertama di dokumen, `href="#main"`, teks `layout.skipLink`. Saat difokus ia terlihat penuh |
| Konten | `<main id="main" tabIndex={-1}>`. Skip link dan banner izin memindahkan fokus ke sini |
| Analitik | Banner izin hanya dirender bila `GA_ID` terisi, di luar `<main>` dan anak langsung `<body>` |

Komponen client yang butuh namespace lain harus dibungkus `NextIntlClientProvider` sendiri. Provider dalam **mengganti** messages, tidak menggabungkan. Karena itu halaman yang memuat form mengirim `{ forms, errors, common }` dari `getMessages()`.

### 2.2 Navigasi, header, footer, menu ponsel

Sumber link: `src/config/site.ts`. Setiap nama adalah segmen path sekaligus key `layout.nav.*`.

| Landmark | Isi wajib | Nama aksesibel dan perilaku |
| --- | --- | --- |
| Header (`banner`) | Link beranda, navigasi utama, pergantian bahasa, tombol tema, link kontak, pemicu menu di layar kecil | Beranda `layout.home`. Navigasi `layout.mainNav` berisi `mainNav`. Kontak `common.startProject` ke `/contact`, tetap terlihat di layar 320px |
| Menu ponsel (`dialog`) | `mainNav`, link kontak, pergantian bahasa, tombol tema | Pemicu `layout.openMenu`, tombol tutup `layout.closeMenu`, judul dialog `layout.menu`, navigasi di dalamnya `layout.mainNav` |
| Footer (`contentinfo`) | Email `mailto:`, link WhatsApp, `layout.location`, `footerNav`, `legalNav`, nama "XYN (Extended Synaptic)", tombol pengaturan analitik bila `GA_ID` terisi | Kontak di dalam `<address>`. Navigasi `layout.footerNav` dan `layout.legalNav`. Teks link WhatsApp: "WhatsApp " diikuti nomornya |

Key yang dipakai: `layout.nav.{services,work,about,ecosystem,insights,faq,privacy,terms}`, `layout.{skipLink,home,mainNav,footerNav,legalNav,menu,openMenu,closeMenu,location}`, `common.startProject`.

- Link navigasi memakai `aria-current="page"` di halamannya sendiri dan `aria-current="true"` di halaman di bawahnya, misalnya `/work/retail-pos` untuk `/work`.
- Menu ponsel: fokus awal di tombol tutup dan terlihat di layar, Escape menutup lalu mengembalikan fokus ke pemicu, memilih link menutup. Menu juga menutup pada `popstate`, `pagehide`, dan saat jendela melebar sampai navigasi utama tampil di header. Breakpoint itu tertulis di JS dan harus sama dengan CSS.
- Tinggi header lama tertanam di beberapa tempat. Ubah bersamaan bila tingginya berubah: `scroll-padding-top` di `<html>`, aturan `::view-transition` di `globals.css`, `e2e/analytics.spec.ts:258`, dan `e2e/transitions.spec.ts:132`. Target anchor tidak boleh tertutup header.

### 2.3 Tema

- Tiga keadaan tersimpan: `system` (bawaan), `light`, `dark`. Disimpan `next-themes` di `localStorage` key `theme`. Kelas `light` atau `dark` ada di `<html>`.
- Tombol berpindah ke tema lawannya. Bila hasilnya sama dengan tema sistem, yang disimpan adalah `system`, sehingga situs kembali mengikuti sistem.
- Nama tombol dipilih oleh CSS, karena server tidak tahu temanya: `layout.darkTheme` saat terang, `layout.lightTheme` saat gelap.
- Halaman 404 dirender di browser, sehingga script awal `next-themes` tidak berjalan di sana. Tombol tema memasang kelas itu sendiri dalam `useLayoutEffect`. Tanpa ini halaman sempat tampil dengan tema yang salah.
- Memuat atau mengganti tema tidak menggeser isi header.

### 2.4 Pergantian bahasa

- Elemen `<a>` biasa (muat penuh), `href` dari `getPathname({ href: pathname, locale })`, dengan `hrefLang` dan `lang` bahasa tujuan. Teksnya tetap di kode: "English" atau "Bahasa Indonesia".
- Query dan hash ditambahkan saat klik. Jangan memakai `useSearchParams`, karena shell keluar dari render statis.
- Link tetap menuju halaman yang sama walau detailnya belum diterjemahkan, dan hasilnya 404. Belum terjadi pada konten mock.

### 2.5 Izin analitik dan event

Modul: `src/lib/analytics.ts` (logika, tidak berubah), `src/components/layout/consent-banner.tsx`, `consent-settings.tsx`.

| Event | Parameter | Pemicu |
| --- | --- | --- |
| `generate_lead` | tidak ada | `POST /api/leads` dijawab berhasil (`use-form-submit.tsx`) |
| `join_waitlist` | tidak ada | `POST /api/waitlist` dijawab berhasil (`use-form-submit.tsx`) |
| `whatsapp_click` | tidak ada | Klik pada `a[href^="https://wa.me/"]` di mana pun, lewat satu listener di `document` milik banner izin |

- Ketiganya lewat `track(event)`. Tidak ada efek tanpa izin. Tidak pernah membawa isi yang diketik. Page view dihitung GA4 Enhanced Measurement, jadi jangan mengirimnya sendiri.
- Link WhatsApp harus berupa `<a>` dengan `href` `https://wa.me/...`. Bila diganti tombol atau URL lain, kliknya tidak terhitung. Klik tengah tidak dihitung.
- Komponen banner harus selalu terpasang walau tidak tampak, karena listener dan `start()`/`stop()` ada di sana.
- `localStorage` key `analytics-consent`: `granted` atau `denied`. Bila storage diblokir, pilihan berlaku untuk kunjungan itu saja. Pilihan di tab lain ikut diterapkan.
- Banner bukan dialog: `<section aria-label={layout.consent.region} tabIndex={-1}>`, tidak mengambil fokus sendiri, halaman tetap bisa dipakai. Tidak dirender di server atau saat hidrasi, sehingga pengunjung yang sudah memilih tidak pernah melihatnya.
- Isi: `layout.consent.text`, link `layout.nav.privacy` ke `/legal/privacy`, dan tombol `layout.consent.accept` dan `layout.consent.decline` dengan bobot yang setara.
- Tombol footer `layout.consent.settings` mengirim event `analytics-settings` (konstanta `SETTINGS_EVENT`) dengan `detail` elemen tombolnya. Banner terbuka lagi dan menerima fokus. Setelah memilih, fokus kembali ke tombol itu, atau ke `#main` bila asalnya tidak ada.
- Banner tidak boleh menutupi elemen yang sedang difokus keyboard. Bila ia menempel di layar, tingginya ditulis ke `--consent-height` di `<html>`. `globals.css` memakainya untuk `scroll-padding-bottom` dan `::view-transition`. Bila terlalu tinggi untuk layarnya, ia ikut alur halaman dan nilainya `0px`.
- Menarik izin menghapus cookie `_ga*` dan memuat ulang halaman. Bila ada isian form, muat ulang ditunda sampai pindah halaman. Isian diperiksa lewat `main input`, `main textarea`, dan `main select` dengan `selectedIndex > 0`.

### 2.6 Metadata dan SEO

`pageMetadata({ path, title, description, locales? })` di `src/lib/metadata.ts` dipakai semua halaman publik:

- `title` memakai `meta.titleTemplate`, kecuali beranda yang judulnya sudah lengkap.
- `alternates.canonical` berprefiks locale, dan `languages` dari `hreflang()`: `id`, `en`, serta `x-default` tanpa locale. Bila hanya satu bahasa yang ada, `x-default` menuju bahasa itu.
- `openGraph`: `type: website`, `siteName` dari `meta.siteName`, `title` tanpa akhiran, `description`, `url`, `locale` (`id_ID`, `en_US`), `alternateLocale`, dan gambar `/{locale}/opengraph-image` 1200x630. `twitter.card: summary_large_image`.
- Halaman detail mengisi `locales` lewat `localesWith((locale) => getX(locale, slug))`.

`src/lib/json-ld.tsx` (server):

| Schema | Dipakai di | Sumber |
| --- | --- | --- |
| `Organization` | Beranda saja | `organization(meta.home.description)` |
| `Service` | Detail layanan | `service(service, locale)` |
| `Article` | Detail artikel | `article(article, locale)`. Penulis "XYN" menjadi `Organization`, selain itu `Person` |
| `BreadcrumbList` | Detail layanan, studi kasus, artikel | `breadcrumbs([{label, href}, ...], locale)`. Item terakhir tanpa `href` |

Render lewat `<JsonLd schema={...} />`, yang meng-escape `<`. Detail layanan dan artikel menaruh schema halaman sebelum `BreadcrumbList` di HTML, dan `seo.spec.ts` membandingkan urutan itu. Tidak ada schema `FAQPage`, rating, atau review.

| File | Kontrak |
| --- | --- |
| `src/app/sitemap.ts` | 46 URL: 8 halaman tetap, 6 layanan, 6 studi kasus, 3 artikel, dikali dua bahasa. Mengikuti `nextCursor`. `lastModified` hanya untuk artikel. Halaman hukum sengaja tidak ada. `revalidate = 3600` |
| `src/app/robots.ts` | Selalu `allow: /`. Baris sitemap hanya di produksi |
| `src/app/manifest.ts` | Nama "XYN (Extended Synaptic)" dan "XYN", `display: browser`, `start_url: /`. Warna ditulis langsung karena tidak bisa membaca CSS |
| `src/app/[locale]/opengraph-image.tsx` | Satu gambar per bahasa. Teks: "XYN", `home.title`, `layout.location`. `alt` "XYN (Extended Synaptic)". Font dibaca dari file di `src/assets/` dan warna ditulis langsung, karena variabel CSS tidak sampai ke sana. Keduanya mengikuti keputusan R3-1. `getTranslations` diberi `locale` secara eksplisit |
| `src/app/icon.png`, `src/app/favicon.ico` | 512px dan 48px. `/icon.png` dirujuk manifest |

### 2.7 Header keamanan dan dampaknya ke komponen

CSP dipasang di `next.config.ts` tanpa nonce. `'unsafe-inline'` dipakai untuk script dan style supaya halaman tetap statis, dan alasannya ada di `docs/SECURITY.md`.

- Font hanya dari situs sendiri lewat `next/font`. Gambar hanya dari situs sendiri, `data:`, atau `blob:`. `next.config.ts` juga belum mengizinkan host gambar luar.
- `frame-src` hanya untuk Cloudflare Turnstile, jadi tidak ada embed video atau peta. `connect-src 'self'`, ditambah Google bila `GA_ID` terisi.
- `eval` hanya diizinkan di `next dev`. Library yang membutuhkannya gagal di produksi.
- Atribut `style` dan `<style>` inline boleh. Halaman tidak bisa dimuat di dalam iframe, termasuk iframe dari situs sendiri.

### 2.8 Error, 404, dan global error

Lihat bagian 4.11.

### 2.9 Transisi halaman: kontrak perilaku

Bentuk geraknya bebas. Perilaku yang wajib:

- Isi halaman berganti berdasarkan **path**. Perubahan query, misalnya filter industri, tidak memicu transisi.
- Tanpa dukungan View Transitions navigasi tetap berjalan, tanpa error di console.
- Tombol kembali mengembalikan posisi scroll yang persis sama. Karena itu tinggi halaman harus sudah final sebelum browser memulihkan scroll.
- Header, footer, dan banner izin tetap terlihat dan menerima klik selama transisi.
- Menu ponsel yang sedang menutup tidak tertutup oleh cuplikan halaman.
- Dengan reduced motion tidak ada yang berpindah atau berubah ukuran. Test `transitions` 190 menuntut pergantian halaman tetap memakai perubahan opacity.
- Nama view transition harus unik per halaman. Elemen mana yang disambungkan antarhalaman diputuskan di R7-1.

Untuk semua gerak: konten ada di HTML server dan terlihat tanpa JavaScript, tidak ada konten yang menunggu animasi, dan gagal memuat kode gerak tidak menimbulkan error. Setelah hidrasi yang terlambat, teks yang sudah terbaca tidak dipindahkan lagi.

### 2.10 Blok isi yang dipakai beberapa halaman

Ini daftar kebutuhan data, bukan usulan komponen.

| Kebutuhan | Dipakai di | Data dan perilaku |
| --- | --- | --- |
| Ajakan menghubungi | Beranda, services, detail layanan, work, studi kasus, about, ecosystem, insights, artikel, FAQ, `/dev/ui`. Tidak ada di contact, legal, 404, error | `layout.ctaBand.{title,body}`, `common.startProject` ke `/contact` (di detail layanan ke `/contact?service={slug}`), `common.whatsapp` ke `site.whatsapp.href` |
| Breadcrumb | Detail layanan, studi kasus, artikel | `<nav aria-label={common.breadcrumb}>`: `common.home` ke `/`, judul indeks ke indeksnya, halaman ini dengan `aria-current="page"`. Disertai JSON-LD |
| Diagram sistem | Beranda, work, studi kasus, detail layanan, about | Lihat di bawah |
| Judul yang menjadi link | Semua daftar | Nama aksesibel link memakai `services.view`, `work.view`, atau `insights.read`, bukan judulnya saja |
| Daftar tanya jawab | Beranda, detail layanan, FAQ | `<details>` bawaan browser (D-33): jawaban ada di HTML dan bisa dibuka tanpa JavaScript |
| Daftar isi | Artikel, legal, FAQ | `<nav>` dengan nama, berisi link ke setiap anchor. Id `toc` dipakai untuk labelnya |
| Prosa Markdown | Artikel, legal, `/dev/ui` | Lihat di bawah |

**Diagram sistem.** Data: `{ nodes: {id, label}[], edges: {from, to}[] }`.

- Edge ganda, ke diri sendiri, atau ke node yang tidak ada diabaikan.
- Node pusat adalah node dengan edge masuk terbanyak, lebih dari satu, dan tidak seri. Diagram boleh tidak punya pusat.
- Edge dari node ke pusat berarti "bagian dari". Edge lain adalah relasi berarah. Arahnya harus terbaca.
- Gambar memakai `role="img"` dengan nama `workDetail.diagram` (`{title}`).
- Padanan teks wajib ada, dalam `<details>` berlabel `workDetail.diagramText`: bagian-bagian sistem (`workDetail.diagramParts`, `{system}`), relasi (`workDetail.diagramRelations`, lalu `workDetail.diagramRelation` dengan `{from}` dan `{to}`), serta node selain pusat yang tidak punya edge menuju pusat. Tanpa pusat, itu berarti semua node.
- Mock berisi 6 sampai 9 node dan 6 sampai 14 edge. Label panjang tidak boleh keluar dari wadahnya, dan padanan teks memuat label utuh.

**Prosa Markdown.** Aturan ini dijaga `src/components/sections/prose.test.ts`. Pindahkan test itu bersama penggantinya.

- Dirender di server dengan `react-markdown` dan `remark-gfm`, `skipHtml: true`. URL `javascript:`, `data:`, dan `vbscript:` tidak aktif.
- H1 di Markdown turun menjadi H2, karena halaman memiliki satu-satunya H1. Setiap H2 mendapat id dari teksnya: huruf kecil, selain huruf dan angka menjadi `-`. Id kembar diberi akhiran `-2`, `-3`. `main` dan `toc` tidak boleh dipakai, dan judul tanpa huruf menjadi `section`.
- Daftar isi dibuat dari H2 yang sama, sehingga tidak bisa berbeda.
- Tabel dan blok kode lebar bergulir di dalam wadah sendiri: `tabIndex={0}`, `role="group"`, nama `insights.table` dan `insights.code`.
- Link internal sudah berprefiks locale, jadi memakai `next/link` biasa, bukan `Link` dari i18n. Link luar memakai `rel="noopener noreferrer"` dan tidak membuka tab baru.
- Gambar hanya menampilkan `alt`. Judul catatan kaki GFM masih berbahasa Inggris.

## 3. Kontrak modul yang tetap dipakai

### 3.1 `src/components/forms/`

R4-2 merancang ulang file `.tsx`. `send.ts` dan logika pengiriman tetap.

| File | Export | Kontrak |
| --- | --- | --- |
| `use-form-submit.tsx` | `useFormSubmit(endpoint: "leads" \| "waitlist")` | Mengembalikan `{ state, submit(data: FormData), field(name, raw, flagEmpty?), preload(), botCheck }`. `botCheck` adalah elemen yang harus dirender di dalam form |
| `lead-form.tsx` | `LeadForm`, tipe `LeadFormState` | Props: `state`, `service?: string \| null`, `botCheck?`, `onSubmit?(data)`, `onField?(name, value, flagEmpty?)`, `onFocus?()`. Tidak mengirim sendiri, sehingga semua state bisa ditampilkan di `/dev/ui` |
| `waitlist-form.tsx` | `WaitlistForm({ products })` | `products: ("xyn-erp" \| "xyn-pos")[]`. Memanggil `useFormSubmit("waitlist")` sendiri |
| `bot-check.tsx` | `BotCheck({ action, ref })`, tipe `BotCheckHandle` | `token()` mengembalikan `{ token }` atau `{ error: "botCheck" \| "botCheckFailed" }`, dan `reset()` |
| `form-parts.tsx` | `FieldErrors`, `FormState`, `useFormFocus(state)`, `takeData(event)`, `fieldProps(id, errors)`, `ErrorSummary`, `Honeypot`, `Consent`, `Failure`, `SubmitButton`, `SuccessPanel` | Potongan bersama kedua form |
| `send.ts` | `normalize`, `toValues`, `messageKey`, `newKey`, `whatsappLink`, `post`, tipe `SendResult` | Tanpa React dan Zod. Dijaga `send.test.ts` |

`FormState`: `idle`, `sending`, `sent`, `invalid` (`errors`, `attempt?`, `quiet?`), `failed` (`message`, `unsure?`, `whatsappText?`). Semua pesan di dalamnya sudah diterjemahkan.

**Field**

| Field | Form | Wajib | Aturan dan atribut |
| --- | --- | --- | --- |
| `name` | lead | Ya | 2 sampai 100 karakter. `autocomplete="name"` |
| `email` | keduanya | Ya | Maksimal 254. `type` dan `inputmode` `email`, `autocomplete="email"`, tanpa periksa ejaan |
| `company` | lead | Tidak | Maksimal 120. `autocomplete="organization"` |
| `phone` | lead | Tidak | E.164 setelah spasi, titik, kurung, dan tanda hubung dibuang. `type` dan `inputmode` `tel`, `autocomplete="tel"` |
| `service` | lead | Ya | `SERVICES`. Terisi dari `?service=` |
| `budget` | lead | Tidak | `BUDGETS` |
| `message` | lead | Ya | 20 sampai 4000 |
| `product` | waitlist | Ya | `PRODUCTS` yang dibuka data |
| `consent` | keduanya | Ya | Tidak dicentang dari awal. Terkirim sebagai `on`, menjadi `true` |
| `website` | keduanya | Harus kosong | Honeypot |

**Setiap kontrol bernama di dalam form ikut terkirim.** Server menolak field yang tidak dikenal, jadi jangan menambah `name` lain. Widget Turnstile memakai `responseField: false` karena alasan ini. Nilai kosong dibuang sebelum dikirim.

**Perilaku wajib**

- Urutan Tab form lead: `name`, `email`, `company`, `phone`, `service`, `budget`, `message`, `consent`, link privasi, Turnstile, tombol kirim (`contact.spec.ts:24`). Di waitlist, `email` harus menjadi field salah pertama (`forms.spec.ts`).
- `aria-describedby` berisi id bantuan lalu id error.
- Pesan gagal adalah elemen baru di setiap percobaan, supaya diumumkan ulang (`forms.spec.ts:233`).
- `<form method="post" noValidate>`. `post` mencegah data pribadi masuk URL bila form terkirim sebelum script berjalan. Tombol kirim `disabled` sampai hidrasi.
- Tanpa `maxLength`, supaya tempelan yang terlalu panjang diberi pesan dan tidak dipotong diam-diam.
- Zod (`lead-schema.ts`) dimuat saat fokus pertama. Bila gagal dimuat dalam 3 detik, server yang memeriksa.
- Field diperiksa saat ditinggalkan, setelah pointer dilepas, supaya pesan baru tidak menggeser tombol yang sedang diklik. Field kosong yang belum disentuh menunggu submit, kecuali `flagEmpty` (pilihan layanan dan produk).
- Submit yang salah: satu ringkasan `role="alert"` (`forms.invalidSummary`), lalu fokus ke field salah pertama. Pesan field tersambung lewat `aria-describedby` tanpa `role="alert"` sendiri. Ringkasan tidak diumumkan ulang saat jumlahnya berkurang (`quiet`), tetapi diumumkan lagi pada submit berikutnya.
- Saat mengirim: field `inert`, tombol `aria-disabled` dan `aria-busy` tetapi tetap menerima fokus, dan status dibacakan lewat `role="status"`. Klik ganda terkirim sekali.
- Berhasil: panel `role="group"` bernama judul sukses menggantikan form dan menerima fokus. Waitlist menyebut nama produknya. Panel yang sudah ada sejak awal tidak mengambil fokus.
- Gagal: `role="alert"` di dalam form, isian tetap ada, dengan link WhatsApp dan `mailto:`. Judulnya `failureTitle`, atau `unsureTitle` bila kiriman mungkin sudah sampai.
- Link WhatsApp di pesan gagal membuka tab baru. Teks yang diketik hanya ditambahkan saat klik (`whatsappLink`), karena GA mencatat `href`. Teks itu hanya ada di form lead dan dipotong agar URL tetap pendek.
- Link kebijakan di persetujuan membuka tab baru, supaya isian tidak hilang.
- Setelah tombol kembali, yang terkirim sama dengan yang terlihat. Karena itu Radix Select memakai `autoComplete="off"`, dan nilai persetujuan ditulis ke input tersembunyi sendiri.
- Pilihan produk yang dibuat sebelum hidrasi tetap ada (`<select>` tidak dikontrol React).

**Turnstile.** Dimuat saat form mendekati layar. Opsi: `action` sesuai endpoint (diperiksa server), `language` locale, `theme` mengikuti tema, `responseField: false`. Widget fleksibel butuh lebar minimal 300px, di bawah itu dipakai ukuran ringkas. Tinggi widget dicadangkan sebelum dimuat agar isi tidak bergeser. `token()` menunggu paling lama 5 detik, tetapi tidak menunggu bila widget minta interaksi. Token hanya untuk satu kiriman.

**Honeypot.** Input teks `website`, tidak terlihat tetapi bukan `display: none`, `tabIndex={-1}`, `aria-hidden`, `autoComplete="off"`, dengan atribut pengabai password manager. Bila terisi, server menjawab 201 palsu tanpa meneruskan data.

**Idempotensi.** Key yang sama untuk isi yang sama. Isi berubah berarti key baru, kecuali hasil sebelumnya tidak pasti (koneksi putus, `internal_error`, `unavailable`). Setelah 409 key dibuang. Token Turnstile selalu baru.

**Jawaban server menjadi pesan**

| Hasil | Yang ditampilkan |
| --- | --- |
| 201 dengan `data.id` | Sukses |
| 422 dengan field yang dikenal | Kembali ke `invalid` dengan pesan per field |
| 422 lain dan kode lain | `errors.codes.{code}`. 429 memakai `{minutes}` dari `Retry-After` |
| Offline, koneksi putus, atau lebih dari 30 detik | `errors.offline` atau `errors.connection` |
| Turnstile gagal | `forms.botCheck` atau `forms.botCheckFailed` |

**Key `messages`**

- Lead: `forms.{optional,invalidSummary,botCheck,botCheckFailed}`, `forms.name.{title,required,tooShort,tooLong}`, `forms.email.{title,help,required,invalid,tooLong}`, `forms.company.{title,tooLong}`, `forms.phone.{title,help,invalid}`, `forms.service.{title,placeholder,required}`, `forms.service.options.*`, `forms.budget.{title,placeholder}`, `forms.budget.options.*`, `forms.message.{title,help,required,tooShort,tooLong}`, `forms.consent.{text,required}`, `forms.lead.{submit,sending,successTitle,successBody,failureTitle,unsureTitle,whatsappText}`.
- Waitlist: `forms.{invalidSummary,botCheck,botCheckFailed}`, `forms.email.{title,required,invalid,tooLong}`, `forms.waitlist.product.{title,placeholder,required}`, `forms.waitlist.product.options.*`, `forms.waitlist.{consent,submit,sending,successTitle,successBody,failureTitle,unsureTitle}`, `forms.consent.required`.
- Keduanya: `errors.codes.*`, `errors.{offline,connection}`, `common.whatsapp`. `forms.consent.text` dan `forms.waitlist.consent` memuat tag `<privacy>`.

### 3.2 `src/lib/`

| File | Export | Sisi |
| --- | --- | --- |
| `analytics.ts` | `GA_ID`, `Choice`, `consent()`, `subscribe(listener)`, `start()`, `stop()`, `choose(choice)`, `track(event)` | Browser |
| `json-ld.tsx` | `organization`, `service`, `article`, `breadcrumbs`, `serialize`, `JsonLd` | Server |
| `lead-schema-values.ts` | `SERVICES` (6 slug layanan dan `unsure`), `BUDGETS`, `PRODUCTS` (`xyn-erp`, `xyn-pos`) | Keduanya, tanpa Zod |
| `lead-schema.ts` | `leadSchema`, `waitlistSchema`, `shapes` | Browser, lewat import dinamis saja |
| `metadata.ts` | `localesWith(find)`, `pageMetadata(...)` | Server |
| `utils.ts` | `cn(...)` | Keduanya. Nama token khusus didaftarkan di `extendTailwindMerge`. Perbarui bila nama token berubah, kalau tidak kelas warna dan ukuran teks saling menghapus |

### 3.3 `src/config/` dan `src/i18n/`

| File | Export |
| --- | --- |
| `config/site.ts` | `site.email`, `site.whatsapp.{label,href}`, `mainNav` (`services`, `work`, `about`, `insights`), `footerNav` (`mainNav` ditambah `ecosystem` dan `faq`), `legalNav` (`privacy`, `terms`) |
| `config/env.ts` | `env`, `parseEnv`. Server saja. Di client hanya `process.env.NEXT_PUBLIC_*` |
| `i18n/routing.ts` | `routing`: `id` dan `en`, default `id`, prefiks selalu ada, `alternateLinks: false` |
| `i18n/navigation.ts` | `Link`, `redirect`, `usePathname`, `useRouter`, `getPathname`. `href` ditulis tanpa locale |
| `i18n/hreflang.ts` | `hreflang(path, locales?)` |
| `i18n/request.ts` | Membaca locale dari `next/root-params`, sehingga halaman tetap statis tanpa `setRequestLocale`. Di route handler, `locale` diberikan eksplisit |
| `proxy.ts` | Mengarahkan path tanpa locale menurut `Accept-Language`. Path `/api` dan path bertitik dilewati |

`src/i18n/messages.test.ts` menjaga: key sama di dua bahasa, tidak ada teks kosong, argumen ICU dan tag sama, setiap nilai kontrak punya label, angka batas di pesan form sama dengan kontrak, jumlah bagian dokumen hukum, dan kata atau tanda terlarang. Yang terlarang termasuk `!`, tanda pisah panjang, serta key bernama `eyebrow`, `kicker`, atau `label`.

### 3.4 Data: `src/server/api/content.ts`

`components/**` tidak boleh mengimpor `server/**`, dan ESLint menolaknya. Halaman mengambil data lalu mengopernya sebagai props.

| Fungsi | Hasil |
| --- | --- |
| `getServices(locale)` | `ServiceSummary[]` |
| `getService(locale, slug)` | `Service \| null` |
| `getCaseStudies(locale, { cursor, limit, industry }?)` | `{ data: CaseStudySummary[], meta: { nextCursor } }` |
| `getCaseStudy(locale, slug)` | `CaseStudy \| null` |
| `getArticles(locale, { cursor, limit }?)` | `{ data: ArticleSummary[], meta: { nextCursor } }`, terbaru dulu |
| `getArticle(locale, slug)` | `Article \| null` |
| `getFaqs(locale)` | `Faq[]`, tanpa halaman |
| `getProducts(locale)` | `Product[]`, tanpa halaman |

- `null` berarti slug tidak ada atau bentuknya tidak sah. Kegagalan lain melempar `ApiError` dan ditangani `error.tsx`, atau versi ISR terakhir tetap disajikan.
- Semua, kecuali dua daftar berhalaman, dibungkus `cache()`, jadi aman dipanggil di `generateMetadata` dan halaman.
- Daftar hanya berisi ringkasan. `role`, `diagram`, `outcomes`, dan `activities` butuh panggilan detail.

| Tipe | Field |
| --- | --- |
| `ServiceSummary` | `slug`, `title`, `summary`, `featured` |
| `Service` | ditambah `description`, `activities[]`, `technologies[]`, `relatedCaseStudySlugs[]`, `relatedFaqIds[]` |
| `CaseStudySummary` | `slug`, `title`, `summary`, `industry`, `clientLabel`, `period`, `cover`, `featured` |
| `CaseStudy` | ditambah `role`, `problem`, `solution`, `features[]`, `diagram`, `technologies[]`, `outcomes[]` |
| `ArticleSummary` | `slug`, `title`, `excerpt`, `category`, `publishedAt`, `updatedAt`, `readingMinutes`, `authorName` |
| `Article` | ditambah `bodyMarkdown` |
| `Faq` | `id`, `category`, `question`, `answer` |
| `Product` | `slug`, `name`, `tagline` (bisa `null`), `description`, `status` (`active`, `planned`, `future`), `waitlistOpen` |

`cover` belum dipakai di halaman mana pun dan `null` di semua mock.

Array yang kosong di mock: `technologies` pada `it-consulting`, `developer-talent`, dan `maintenance-support`, serta `relatedCaseStudySlugs` pada ketiganya dan `product-design`. Bagian yang kosong tidak dirender, termasuk judulnya.

Route handler `/api/leads`, `/api/waitlist`, dan `/api/health`, serta `src/server/**`, tidak berubah. Kontraknya ada di `docs/API.md` dan `docs/SECURITY.md`. Batas kiriman 5 per 10 menit per pengunjung dan endpoint juga berlaku saat Anda menguji form di lokal.

## 4. Halaman

Semua halaman memakai `pageMetadata` dengan key `meta.{halaman}.{title,description}` dan OG bersama, kecuali disebut lain. Ajakan, breadcrumb, diagram, dan prosa dijelaskan di 2.10 dan tidak diulang. Link keluar ke WhatsApp dari ajakan dan footer ada di hampir semua halaman, dan kliknya memicu `whatsapp_click`.

### 4.1 `/` Beranda

- **Tugas:** pengunjung paham apa yang dikerjakan XYN, melihat bukti, dan bisa menghubungi.
- **Data:** `getServices`, `getCaseStudies`, `getFaqs`, lalu detail lewat `getService` dan `getCaseStudy`.
- **Metadata:** `meta.home.{title,description}`. JSON-LD `Organization`.
- **Params, query:** tidak ada.

| Isi (menurut abjad) | Data dan key |
| --- | --- |
| Ajakan | 2.10 |
| Alasan memilih XYN | `home.why.title`, `home.why.points.{fullStack,scalable,stack,transparent,local,longTerm}.{title,body}`. Hanya `home.why.points.{fullStack,scalable,stack}.proof` yang punya bukti |
| Cara kerja | `home.process.title`, `home.process.steps.{discovery,proposal,kickoff,development,handover,support}.{title,body}`. Urutan langkah ini bermakna |
| FAQ | `home.faq.{title,all}`, link ke `/faq`. Lima pertanyaan dengan id tetap di kode: `project-cost`, `start-project`, `project-duration`, `code-ownership`, `existing-tech-stack` |
| Layanan | `home.services.{title,all}`, link ke `/services`. `slug`, `title`, `summary`. Tersedia juga `featured`, `description`, serta `title`, `slug`, dan `role` studi kasus terkait |
| Pembuka | `home.{title,subtitle}`, `common.startProject` ke `/contact`, `common.viewWork` ke `/work` |
| Studi kasus | `home.work.{title,body,all}`, link ke `/work`. Tersedia per proyek: `slug`, `title`, `clientLabel`, `role`, `summary`, `diagram`, `outcomes`, `featured` |
| Teknologi | `home.technology.title`, `home.technology.{frontend,backend,data,infrastructure,monitoring}.{title,items}`. `items` adalah teks dipisah koma dan spasi |

- Key lain: `services.view` (`{name}`), `work.view` (`{title}`), `workDetail.role`. `home.work.{previous,next}` boleh dilepas.
- **Kosong:** FAQ atau detail yang tidak ditemukan dilewati tanpa error.
- **`outcomes`** ditulis sebagai kalimat: titik ditambahkan bila belum ada.
- **Anchor:** tidak ada yang ditautkan.
- **Tanpa JavaScript:** semua teks, langkah, proyek, dan FAQ terbaca. Kontrol yang butuh JavaScript disembunyikan.
- **Event:** hanya `whatsapp_click`.

### 4.2 `/services`

- **Tugas:** membandingkan enam layanan dan empat model kerja sama.
- **Data:** `getServices`, lalu `getService` per slug. Field: `slug`, `title`, `summary`, `activities`, `featured`.
- **Metadata:** `meta.services.{title,description}`.

| Isi (menurut abjad) | Key |
| --- | --- |
| Ajakan | 2.10 |
| Layanan | `services.view`, link ke `/services/{slug}` |
| Model kerja sama | `services.models.title`, `services.models.bestFor`, `services.models.{project,retainer,augmentation,consultation}.{title,fit,body}` |
| Pembuka | `services.{title,intro}` |

- **Anchor, query, JSON-LD:** tidak ada.

### 4.3 `/services/[slug]`

- **Tugas:** menjelaskan satu layanan dengan bukti, lalu mengarah ke kontak dengan layanan sudah terpilih.
- **Data:** `getService`, `getCaseStudy` untuk setiap `relatedCaseStudySlugs`, `getFaqs` disaring dengan `relatedFaqIds` menurut urutan id di layanan. `getServices` untuk slug statis.
- **Metadata:** `title` dan `summary` layanan, dengan `localesWith`. JSON-LD `Service` dan `BreadcrumbList`.

| Isi (menurut abjad) | Data dan key |
| --- | --- |
| Ajakan | 2.10, dengan `?service={slug}` |
| Breadcrumb | Induk `services.title` |
| FAQ terkait | `serviceDetail.faqs`. Tidak ada bila kosong |
| Pembuka | `title`, `description`, `serviceDetail.discuss` ke `/contact?service={slug}` |
| Studi kasus terkait | `serviceDetail.caseStudies`, `work.view`, `workDetail.role`. `slug`, `title`, `clientLabel`, `role`. `summary` dan `diagram` juga tersedia. Tidak ada bila kosong |
| Teknologi | `serviceDetail.technologies`, `technologies[]`. Tidak ada bila kosong |
| Yang dikerjakan | `serviceDetail.activities`, `activities[]` |

- **Anchor:** tidak ada.

### 4.4 `/work`

- **Tugas:** menemukan studi kasus yang relevan dan melihat peran founder di tiap proyek.
- **Data:** `getCaseStudies` (halaman pertama API saja), lalu `getCaseStudy` per slug. Field: `slug`, `title`, `summary`, `industry`, `clientLabel`, `role`, `featured`, `diagram`.
- **Metadata:** `meta.work.{title,description}`.
- **Key:** `work.{title,intro,count,countIn,view}`, `work.filter.{title,all}`, `work.filter.industries.{manufacturing,retail,finance,technology}`, `workDetail.role`.
- **Isi:** ajakan, daftar proyek, filter industri, pembuka.

**Filter industri**, `?industry=`:

- Berjalan di browser atas proyek yang sudah dirender server. HTML statis memuat semuanya. Pilihan dibuat dari industri yang ada di data: "Semua" lebih dulu, lalu menurut kemunculannya (`work.spec.ts:33`). Halaman hanya punya satu `role="status"`.
- Radio bawaan `name="industry"` di dalam `<fieldset>` dengan `<legend>`. Hasil diumumkan di `role="status"`, dan kalimatnya menyebut industri supaya teks selalu berubah.
- URL diganti dengan `history.replaceState`. Query lain dan hash dipertahankan. Nilai kosong menghapus parameternya.
- Nilai tidak dikenal menampilkan semua. Filter mengikuti tombol kembali, muat ulang, link ke `/work` tanpa query, dan pergantian bahasa.
- Pilihan yang dibuat sebelum script berjalan menang atas URL, dan fokusnya tetap.
- `useSearchParams` harus sendirian di dalam `<Suspense>`, karena React membuang HTML statis di sekitarnya.
- Tanpa JavaScript filter disembunyikan dan semua proyek tampil. Bila hanya file JS yang gagal dimuat, filter terlihat tetapi tidak bekerja.

- **Anchor:** tidak ada.

### 4.5 `/work/[slug]`

- **Tugas:** bukti kerja: masalah, solusi, dampak, dan peran founder yang jelas.
- **Data:** `getCaseStudy`, semua field kecuali `cover` dan `featured`. `getCaseStudies` untuk proyek berikutnya dan slug statis.
- **Metadata:** `title` dan `summary`, dengan `localesWith`. JSON-LD `BreadcrumbList` saja.

| Isi (menurut abjad) | Data dan key |
| --- | --- |
| Ajakan | 2.10 |
| Breadcrumb | Induk `work.title` |
| Dampak | `workDetail.outcomes`, `outcomes[]`, diakhiri titik |
| Diagram sistem | `diagram`, 2.10 |
| Fakta proyek | `workDetail.{client,industry,role,period}`. `clientLabel`, `industry` lewat `work.filter.industries.*`, `role`, `period` |
| Fitur | `workDetail.features`, `features[]` |
| Masalah | `workDetail.problem`, `problem` |
| Pembuka | `title`, `summary` |
| Proyek berikutnya | `workDetail.next`, `work.view`. `slug`, `title`, `summary` proyek setelahnya di daftar. Setelah yang terakhir kembali ke yang pertama. Tidak ada bila hanya satu proyek |
| Solusi | `workDetail.solution`, `solution` |
| Teknologi | `workDetail.technologies`, `technologies[]` |

- **Anchor:** tidak ada.
- Nama klien tekstil tidak ditulis. Lihat batas klaim di `docs/CONTENT.md`.

### 4.6 `/about`

- **Tugas:** menunjukkan siapa XYN, arti namanya, dan siapa yang mengerjakan.
- **Data:** tidak ada panggilan API. Semua dari `about`.
- **Metadata:** `meta.about.{title,description}`. Tanpa JSON-LD.

| Isi (menurut abjad) | Key |
| --- | --- |
| Ajakan | 2.10 |
| Alasan berdiri | `about.story.{title,body}` |
| Arti nama | `about.name.{title,extended,synaptic,combined}`, `about.name.{diagram,diagramText,diagramParts}`, `about.name.nodes.{business,technology,people,xyn}` |
| Founder | `about.founder.{title,name,role,body}`, `common.viewWork` ke `/work` |
| Misi | `about.mission.{title,body}` |
| Nilai | `about.values.title`, `about.values.{connected,extensible,innovative,trustworthy,humanFirst}.{title,body}` |
| Pembuka | `about.{title,intro}` |
| Visi | `about.vision.{title,body}` |

- Diagram nama: tiga node (`business`, `technology`, `people`) tersambung ke `xyn`. Tidak punya relasi lain. Padanan teksnya wajib, dengan urutan Bisnis, Teknologi, Manusia (`about-ecosystem.spec.ts:49`).
- **Anchor:** tidak ada.

### 4.7 `/ecosystem`

- **Tugas:** menjelaskan Xyn Hub, membedakan yang sudah ada dari yang direncanakan, dan menerima waitlist.
- **Data:** `getProducts`. Semua field. Mock: 2 `active`, 4 `planned`, 3 `future`.
- **Metadata:** `meta.ecosystem.{title,description}`. Tanpa JSON-LD.

| Isi (menurut abjad) | Key |
| --- | --- |
| Ajakan | 2.10 |
| Pembuka | `ecosystem.{title,intro}` |
| Produk menurut status | `ecosystem.status.{active,planned,future}`, `ecosystem.unavailable.{planned,future}`. `name`, `tagline`, `description` |
| Waitlist | `ecosystem.waitlist.{title,body,noScript}`, `WaitlistForm`, lalu 3.1 |

- Status menjadi bagian heading setiap produk, sehingga nama aksesibelnya "Xyn ERP Direncanakan". Test 16 menuntut nama produk berupa H3, `main h3` tepat sebanyak produk, dan H2 kelompoknya berisi label status. Produk `planned` dan `future` selalu disertai kalimat bahwa produk itu belum tersedia, dan tidak punya link.
- Produk `xyn` punya link `ecosystem.viewServices` ke `/services`.
- **Kosong:** kelompok tanpa produk tidak dirender. `tagline` bisa `null`.
- Waitlist hanya menawarkan produk yang ada di `PRODUCTS` dan `waitlistOpen: true`. Tanpa produk terbuka, seluruh bagian waitlist tidak ada.
- **Anchor:** `waitlist`. Tidak ada link di situs yang menuju ke sana saat ini. Dipakai `about-ecosystem.spec.ts` dan `transitions.spec.ts`.
- **Tanpa JavaScript:** `<noscript>` berisi `ecosystem.waitlist.noScript` dan link `mailto:`. Tombol kirim tetap nonaktif.
- **Event:** `join_waitlist`.
- **Gerak:** elemen yang difokus keyboard tidak boleh tertutup isi lain, dan klik mouse setelah fokus keyboard tetap mengenai sasarannya.

### 4.8 `/insights` dan `/insights/[slug]`

- **Tugas:** indeks membantu memilih artikel. Detail nyaman dibaca dan mengarah ke artikel lain.
- **Data indeks:** `getArticles`, halaman pertama API saja. `slug`, `title`, `excerpt`, `category`, `publishedAt`, `readingMinutes`. Artikel terbaru ada di indeks nol.
- **Data detail:** `getArticle`, semua field. `getArticles` untuk artikel lain (semua kecuali yang dibuka) dan slug statis.
- **Metadata:** indeks `meta.insights.{title,description}`. Detail `title` dan `excerpt`, dengan `localesWith`. JSON-LD detail: `Article` dan `BreadcrumbList`. OG `type` detail tetap `website`.

| Key | Dipakai di |
| --- | --- |
| `insights.title` | Keduanya. Di detail sebagai induk breadcrumb |
| `insights.intro` | Indeks |
| `insights.{read,readingTime}` | Keduanya |
| `insights.{author,published,updated,contents,more}`, `insights.{table,code}` | Detail |

- **Isi detail:** ajakan, artikel lain, breadcrumb, daftar isi, isi artikel, kategori, penulis, tanggal, waktu baca.
- Tanggal diformat `dateStyle: "long"` di zona `Asia/Jakarta`, dalam `<time dateTime>`. "Diperbarui" hanya muncul bila harinya berbeda dari tanggal terbit.
- **Kosong:** tanpa H2 tidak ada daftar isi. Tanpa artikel lain bagian itu hilang.
- **Anchor:** id setiap H2 dari isi artikel, ditautkan daftar isi. H2 di luar isi artikel tidak boleh ber-id, karena test mencocokkan `main h2[id]` dengan daftar isi. `toc` untuk labelnya.
- Isi artikel menaut ke `/{locale}/contact` dan `/{locale}/work/{slug}`.

### 4.9 `/faq`

- **Tugas:** menemukan jawaban dengan cepat dan membagikan link ke satu pertanyaan.
- **Data:** `getFaqs`, semua field. Mock: 30 pertanyaan dalam 8 kategori.
- **Metadata:** `meta.faq.{title,description}`. Tanpa JSON-LD.
- **Key:** `faq.{title,intro,nav,anchor}`, `faq.categories.{about,services,technology,process,pricing,support,legal,ecosystem}`.
- **Isi:** ajakan, navigasi kategori, pembuka, pertanyaan per kategori. Kategori tampil menurut kemunculannya di data, dan kategori tanpa pertanyaan tidak ada.

| Anchor | Ditautkan oleh |
| --- | --- |
| `topic-{category}` | Navigasi kategori. Prefiks mencegah bentrok dengan id pertanyaan |
| `{faq.id}`, misalnya `project-cost`, `warranty` | Link pada pertanyaannya sendiri (nama `faq.anchor`, `{question}`), dan link yang dibagikan dari luar. Id ini tidak boleh berubah |
| `toc` | Label navigasi kategori |

- Hash yang menuju pertanyaan membuka `<details>` itu dan menggulirnya ke bawah header, saat halaman dimuat dan saat `hashchange`. Bila sudah terbuka, posisi scroll tidak diubah. Target harus tetap berupa elemen `<details>`, atau logikanya disesuaikan.
- Link pada pertanyaan hanya ada di halaman ini. Di beranda dan detail layanan, pertanyaan tidak memakai id sebagai anchor.
- Tidak ada `<details>` selain pertanyaan di halaman ini (`reading.spec.ts:48`).
- **Tanpa JavaScript:** semua pertanyaan bisa dibuka.

### 4.10 `/contact`

- **Tugas:** mengirim kebutuhan proyek, atau memilih kontak langsung.
- **Data:** tidak ada panggilan API. `site` dan `src/lib/lead-schema-values.ts`.
- **Metadata:** `meta.contact.{title,description}`. Tanpa JSON-LD.

| Isi (menurut abjad) | Key |
| --- | --- |
| Form | `contact.form` sebagai judul, `LeadForm`, 3.1 |
| Kontak langsung | `contact.direct.{title,whatsapp,email,location}`, nomor dan link WhatsApp, `mailto:`, `layout.location` |
| Pembuka | `contact.{title,intro}` |
| Tanpa JavaScript | `contact.noScript` di dalam `<noscript>` |

- **Query `?service=`:** dibaca sekali dari `window.location` setelah hidrasi, bukan dengan `useSearchParams`, supaya form tetap ada di HTML statis. Nilai yang tidak dikenal diabaikan. Pilihan pengunjung menang, dan pilihan awal tetap ada saat query hilang. Pengirim query: detail layanan.
- **Tanpa JavaScript:** kontak langsung dan field terlihat, tombol kirim nonaktif.
- **Anchor:** tidak ada. Id field dibuat `useId` dan tidak boleh ditautkan.
- **Event:** `generate_lead`, `whatsapp_click`.
- Halaman ini tidak memakai ajakan bersama. Janji waktu respons hanya boleh muncul sekali per halaman, dan di sini ada di `contact.intro`.

### 4.11 Halaman hukum, sistem, dan dev

**`/legal/[doc]`** (`privacy`, `terms`)

- **Data:** `content/legal/{doc}.{locale}.md`, dibaca saat build. Berubah hanya lewat deploy. Isinya tidak diubah oleh redesign.
- **Key:** `legal.{privacy,terms,contents}`, `insights.{table,code}`, `meta.{privacy,terms}.{title,description}`. H1 memakai `legal.*`, bukan `meta.*`, dan versi ID privacy lebih pendek dari nama dokumennya.
- **Metadata:** `robots: { index: false }` sampai ditinjau ahli hukum (U4). Tidak ada di sitemap. Dokumen selain keduanya menjawab 404.
- **Anchor:** id setiap H2, misalnya `4-hak-anda-uu-pdp-indonesia`, ditautkan daftar isi. Id berbeda per bahasa.
- **Yang menaut ke sini:** footer, banner izin, dan persetujuan di kedua form.
- Tidak memakai ajakan, breadcrumb, atau JSON-LD.

**404** (`not-found.tsx`, `[...rest]/page.tsx`)

- Path tanpa rute hanya sampai ke `[locale]/not-found.tsx` lewat `[...rest]`, yang memanggil `notFound()` dan mengekspor ulang `generateMetadata`. Tanpa itu judul kembali ke judul layout.
- **Key:** `errors.notFound.{title,body}`, `common.{backHome,viewWork,whatsapp}`. Link: `/`, `/work`, WhatsApp.
- **Metadata:** judul "`errors.notFound.title` | XYN", tanpa canonical. Status 404.
- HTML dari server kosong, tanpa header maupun H1, dan isinya dirender di browser. Tanpa JavaScript halaman ini kosong. Ini perilaku Next pada `notFound()`.
- Path bertitik dengan locale asing, misalnya `/foo.bar`, mendapat 404 bawaan Next berbahasa Inggris tanpa shell.

**Error** (`error.tsx`, Client Component)

- Menerima prop `retry`. `role="alert"`, karena isi berganti tanpa navigasi. Shell tetap ada.
- **Key:** `errors.error.{title,body,retry}`, `common.{backHome,whatsapp}`. Tombol coba lagi, link `/`, link WhatsApp.

**Global error** (`global-error.tsx`, Client Component)

- Mengganti root layout, jadi tidak ada locale, messages, tema, atau analitik. Teks dua bahasa ditulis langsung di file, `<html lang="id">` dengan bagian Inggris ber-`lang="en"`, dan `<title>` sendiri.
- Tombol `retry`, lalu `<a>` biasa ke `/id`, `/en`, dan WhatsApp. Muat penuh disengaja, karena state client mungkin penyebabnya.

**`/dev/ui` dan `/dev/motion`**

- Alat internal berbahasa Indonesia (`lang="id"`), `noindex, nofollow`. `await connection()` lalu `notFound()` bila `APP_ENV` bukan `local`, `test`, atau `preview`. Diperiksa per permintaan, supaya image dari lingkungan lain tidak membukanya.
- `/dev/ui` menampilkan semua komponen dasar dan kelima state `LeadForm`. Key: `forms.{name,service,consent}.required`, `forms.email.invalid`, `forms.company.tooLong`, `forms.phone.invalid`, `forms.message.tooShort`, `errors.codes.unavailable`. Halaman membungkusnya dengan `{ forms, errors, common }`. Ada contoh tabel dan kode lebar, serta tombol yang sengaja memicu `error.tsx`.
- `/dev/motion` menguji gerak lama dan hilang bersama R7-2. Saat itu lepas juga dari `security.spec.ts:121`, `home.spec.ts:361`, dan `motion.spec.ts:5`.
- Anchor di sini (`navigation`) hanya contoh.

## 5. Perilaku yang dijaga e2e

Nomor adalah baris awal test pada commit `36b5ebb`. Test yang "tetap" boleh ditulis ulang selector-nya, tetapi maksudnya tidak boleh dilemahkan. Tiga project berjalan: Chromium desktop, Chromium ponsel, dan WebKit ponsel. CI menjalankan `analytics` dan `security` sekali lagi pada build dengan `NEXT_PUBLIC_GA_ID`.

| Spec | Tetap | Boleh diganti |
| --- | --- | --- |
| `about-ecosystem` | 16 status produk dan tanpa JavaScript, 49 padanan teks diagram, 60 axe, 82 tanpa scroll samping dan target 44px, 105 teks 200%, 122 statis dan metadata | Cara 16 menemukan kelompok produk |
| `analytics` | Semua. Di 322, kedua tombol izin harus setara | Di 258, pemeriksaan nilai CSS `position` dan angka tinggi header. Pemeriksaan fokus tidak tertutup tetap |
| `contact` | Semua | Di 159, batas tinggi field. Cara memeriksa pilihan bila Radix Select diganti `<select>` |
| `forms` | Semua | Tidak ada |
| `home` | 12 axe, 101 tanpa JavaScript, 122 tanpa scroll samping, target 44px, dan label diagram tidak terpotong, 159 metadata, 373 judul terlihat sejak frame pertama | 36, 51, 71, 91, 354, dan seluruh kelompok 187. Dari 91, 277, 330, dan 341 maksudnya tetap: fokus keyboard terlihat, reduced motion, dan tanpa JavaScript. Jumlah heading dan nomor section di 101, serta jumlah label di 122 |
| `i18n` | Semua | Tidak ada |
| `motion` | 50 tanpa JavaScript, 58 reduced motion, 72 gagal memuat, 111 CLS di bawah 0,1, 277 fokus tidak tertutup, 302 klik mengenai sasaran, 344 axe. Berlaku untuk gerak baru di halaman penggantinya | Sisanya, termasuk 43 bila GSAP dilepas. JS gerak tetap tidak boleh membebani muat awal |
| `reading` | Semua | Ambang jarak di 29 dan 48, selama target tidak tertutup header |
| `security` | Semua | 205 menyebut nama font. Sesuaikan bila font berubah |
| `seo` | Semua. Test 42 menuntut setiap halaman di sitemap terjangkau lewat `<a>` di HTML server mulai dari beranda, tidak ada link internal ke halaman lain selain legal, dan setiap `#hash` punya id di HTML server. Angka 46 dan daftar tipe schema hanya berubah bila isinya memang berubah | Tidak ada |
| `services` | 25 alur sampai kontak dengan layanan terpilih, 41 404, 78 axe, 99 dan 138 muat di layar, 149 dibuat saat build, 154 tanpa JavaScript, 173 metadata | 48, kecuali maksudnya: bagian kosong tidak dirender. Selector heading dan `dt` di 154 |
| `shell` | 22 axe, 42 skip link, 58 urutan Tab lengkap dan fokus terlihat, 80 kontak di 320px, 91 dan 120 menu, 153 bahasa, 168 dan 200 tema, 214 teks 200%, 231 header tidak bergeser, 268 tidak ada kata terpotong, 293 error | 145. Urutan nama persis dan ukuran outline di 58 |
| `smoke` | Semua. Juga dijalankan dari `main` terhadap situs yang sudah dirilis, jadi tidak boleh bergantung pada copy | Tidak ada |
| `transitions` | 132, 166, 181, 190, 204, 219, 251: kontrak di 2.9 | 73, 97, 233 (kecuali posisi scroll tombol kembali), 274, 306, 324, 341, 355 |
| `ui` | 26 axe dengan overlay terbuka, 58 keyboard dan fokus kembali, 99 target 44px, 126 tombol memuat tetap fokus, 134 tombol tutup tetap terlihat | Komponen yang dihapus R3-2 |
| `work` | Semua alur filter, 99 tanpa JavaScript, 113 proyek berikutnya, 127 404, 137 axe, 157 muat di layar | Jumlah heading di 99, selector proyek |

Unit test yang ikut terdampak: `src/app/globals.test.ts` (kontras token, R3-1), `src/components/motion/gsap.test.ts` (durasi dan easing sama dengan CSS), `src/components/sections/prose.test.ts`, `system-diagram-layout.test.ts`, `src/i18n/messages.test.ts`, `src/app/sitemap.test.ts`, `src/components/forms/send.test.ts`, `src/lib/lead-schema.test.ts`, dan `src/lib/json-ld.test.ts`.

## 6. Selector yang diandalkan

| Selector | Diandalkan oleh |
| --- | --- |
| `main`, `#main`, satu `h1` per halaman | Hampir semua spec, skip link, banner izin |
| `html[lang]`, kelas `light` atau `dark` di `html` | `shell`, `i18n`, `security`, `smoke`, semua test axe |
| Landmark `banner`, `contentinfo`, `navigation` dengan nama di 2.2, `dialog` "Menu" | `shell`, `analytics`, `contact`, `work`, `transitions`. `[role="dialog"]` juga dipakai `globals.css` untuk 2.9 |
| `region` bernama `layout.consent.region`, `body > section[aria-label]` | `analytics` |
| `main form`, `main [name=...]`, `main form [role=alert]`, `[inert]`, `[aria-busy=true]`, `[type=submit]` | `forms`, `contact`, `analytics`, `security`, serta `useFormFocus` dan `takeData` |
| `combobox`, `option`, `checkbox` dengan nama label. Elemen dengan `aria-required` | `contact`, `forms`, `services`, `security`, `analytics` |
| `group` bernama judul sukses. `group` "Tabel" dan "Kode" | `forms`, `contact`, `reading` |
| `radio`, `fieldset`, `status`, `main li > article` | `work` |
| `navigation` "Daftar isi", `main h2[id]`, `details` dengan id pertanyaan, `#project-cost`, `#warranty` | `reading`, `seo`, pembuka FAQ dari hash |
| `#waitlist` | `about-ecosystem`, `transitions` |
| `a[href^="https://wa.me/"]` | Event `whatsapp_click` |
| `main a[href^="mailto:"]` di dalam `noscript` | `about-ecosystem` |
| `main section` yang memuat heading `workDetail.next`, dengan tepat satu link | `work` |
| `role="img"` dengan nama diagram, `svg rect + text` | `about-ecosystem`, `home`, `work`. `rect + text` mengikuti gambar lama dan boleh diganti |
| `[data-lead]` dengan nama state, tombol "Picu error" dan "Ganti tema", `#service`, `#consent` | `/dev/ui` untuk `contact`, `shell`, `ui` |
| `data-tone`, `data-active`, `data-head`, `data-testid`, `#work-track` | Hanya test tampilan lama. Tidak perlu dipertahankan |

Bila `<select>` bawaan menggantikan Radix Select di form kontak (R4-2): perannya tetap `combobox`, tetapi `toHaveText` akan membaca semua pilihan dan klik pada `option` tidak bekerja. Pakai `selectOption` dan periksa nilainya. Periksa juga test wajib isi (`contact.spec.ts:166`), karena elemen bawaan memakai `required`, bukan `aria-required`.

## 7. Tidak yakin

- Link dari luar situs ke `#waitlist` atau ke id pertanyaan FAQ tidak bisa diketahui dari kode. Anggap ada, dan pertahankan keduanya.
- Dengan `?service=`, pilihan layanan dihitung sebagai isian oleh `stop()` di `analytics.ts`, sehingga muat ulang saat izin ditarik bisa tertunda walau pengunjung belum mengetik. Disimpulkan dari kode, belum diuji.
- Perilaku saat API berisi lebih dari satu halaman studi kasus atau artikel belum pernah diuji di halaman. Hanya sitemap yang mengikuti `nextCursor`.
