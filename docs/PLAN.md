# Rencana

Hanya berisi pekerjaan yang aktif. Sisa menuju rilis (P6, P7) ada di `docs/RELEASE.md`. Task yang sudah selesai (P0 sampai P6, P8) dihapus dari sini. Bila perlu: `git show 30f9af4:docs/PLAN.md`.

Tanda task: **langsung** dikerjakan orchestrator, **berat** memakai model sesi, **keamanan** mendapat review khusus. Tanpa tanda dikerjakan sub-agent `sonnet`.

`package.json`, `pnpm-lock.yaml`, `next.config.ts`, dan `docs/*` hanya diubah orchestrator, kecuali tercantum di daftar file task. Di `messages/*.json`, tiap task hanya mengubah namespace-nya.

## Redesign total (R1 sampai R8)

Diminta user pada 2027-01-02 (D-39). Semua halaman dirancang ulang dari nol, dan tampilan hasil P1 sampai P5 tidak menjadi acuan. Dikerjakan sebelum rilis. Satu wave satu sesi baru. Prompt untuk memulai terminal ada di `docs/prompts/START.md`, langkah tiap wave di `docs/prompts/r<nomor>.md`, dan aturan bersama, pembagian skill, serta gerbangnya di `docs/prompts/README.md`.

| Wave | Task | Prioritas | Paralel di dalam wave | Bergantung | Berhenti untuk user |
| --- | --- | --- | --- | --- | --- |
| R1 Persiapan | R1-1 → R1-2 → R1-3 | Kritis | Tidak | - | - |
| R2 Arah visual | R2-1 → R2-2 → R2-3 | Kritis | Ya, 3 peneliti lalu 3 prototipe | R1 | Pilih arah |
| R3 Design system dan shell | R3-1 → (R3-2, R3-3, R3-4) | Kritis | Ya, 3 setelah R3-1 | R2 | - |
| R4 Beranda dan form | R4-1, R4-2 | Kritis | Ya, 2 | R3 | Setujui beranda |
| R5 Layanan, portofolio, bacaan | R5-1, R5-2, R5-3 | Tinggi | Ya, 3 | R4 | - |
| R6 Tentang, ekosistem, halaman sistem | R6-1, R6-2 | Tinggi | Ya, 2 | R4 | - |
| R7 Gerak dan pembersihan | R7-1 → R7-2 | Sedang, R7-2 kritis | Tidak | R5, R6 | - |
| R8 QA dan gabung | R8-1 → R8-2 → R8-3 | Kritis | Ya, 3 auditor | R7 | Izin merge |

Antar wave hanya **R5 dan R6** yang boleh berjalan bersamaan, di dua terminal. P6-3 di `docs/RELEASE.md` tidak menyentuh tampilan, jadi bisa dikerjakan kapan saja dari `main`.

### R1. Persiapan

**R1-1. Skill · langsung**
- **File:** `.claude/skills/*`, `.claude/skills/THIRD_PARTY.md`
- **Catatan:** sebagian skill Emil sudah dipasang user di `~/.claude/skills`. `prototype`, `learn-taste`, `ui-research`, dan `gestures` belum ada di sana, dan salinan lama di repo masih versi sebelumnya.
- **Langkah:** jalankan `npx skills@latest add emilkowalski/skills` untuk project ini dan Claude Code saja, tanpa `animate-expo` dan `write-swift`. Periksa opsinya dengan `--help`, dan pakai mode salin, bukan symlink. Baca diff-nya dan pastikan tidak ada script. `animate`, `review-animations`, dan `animation-performance` sudah tidak ada di sumbernya. Isinya pindah ke `emil-design-eng` dan `improve-animations`, jadi hapus ketiganya. Pertahankan LICENSE dan perbarui hash.
- **Verifikasi:** setiap skill Emil di `docs/prompts/README.md` punya `SKILL.md`, dan `pnpm check` lulus.

**R1-2. Inventaris tanpa tampilan · berat**
- **File:** `docs/redesign/INVENTORY.md`, `.design/old/` (di-gitignore)
- **Langkah:** untuk tiap halaman tulis tugas halaman, fungsi data dan field, namespace `messages`, metadata dan JSON-LD, `revalidate` dan `dynamicParams`, anchor, state, event analitik, dan perilaku yang dijaga e2e. Sertakan kontrak `forms/`, `lib/`, dan `config/`. Jangan menulis urutan section, tata letak, ukuran, atau warna. Terakhir, ambil screenshot semua halaman di 390 dan 1440 untuk uji beda.
- **Selesai jika:** halaman bisa dibangun ulang tanpa membuka `page.tsx` lama.

**R1-3. Lepas kunci tampilan lama · langsung**
- **File:** `DESIGN.md`, `PRODUCT.md`, `AGENTS.md`, `docs/WORKFLOW.md`, `docs/CONTENT.md`, `.claude/rules/{ui,motion}.md`, `.claude/skills/next-task/SKILL.md`
- **Langkah:** sisakan di DESIGN hanya brand yang tetap, batas aksesibilitas, dan tabel anti-slop. Tandai bagian lain "ditentukan di R3-1". Di rules, hapus kewajiban memakai `PageHeader`, `CtaBand`, dan komponen lama. Di CONTENT, "Urutan beranda" menjadi daftar isi tanpa urutan. Ganti nama skill yang sudah dihapus.
- **Verifikasi:** `git grep -nE 'review-animations|animation-performance' -- docs .claude/rules DESIGN.md AGENTS.md` hanya menemukan catatan riwayat.

### R2. Arah visual

**R2-1. Riset · tiga sub-agent paralel, hanya baca**
- **Topik:** (a) beranda dan bukti kerja perusahaan jasa software, (b) halaman layanan, studi kasus, dan artikel, (c) navigasi, form, dan perilaku di ponsel.
- **Hasil:** `.design/research/{home,pages,nav-forms}.md`, masing-masing satu rekomendasi dengan nilai yang diukur dan sumbernya. Bukan moodboard.

**R2-2. Tiga prototipe · berat, tiga sub-agent paralel**
- **File:** `src/app/[locale]/dev/prototypes/<nama>/**`, dijaga `APP_ENV` seperti halaman dev lain
- **Langkah:** tiap arah membangun beranda utuh dan satu detail studi kasus dengan data dan copy asli, kedua tema, 390 dan 1440, termasuk gerak. Token dibatasi di folder prototipe. Font bebas selama bukan Syne tebal. Tanpa logo, foto, testimoni, atau angka palsu. Harness mengikuti `PICKER.md` milik skill `prototype`.
- **Selesai jika:** dari kerangka hitam putih saja, ketiganya tetap terlihat berbeda satu sama lain dan dari situs lama.

**R2-3. Penilaian dan pilihan · dua reviewer, lalu user**
- **Hasil:** pilihan user di `docs/DECISIONS.md`, termasuk bagian yang diambil dari arah lain.

### R3. Design system dan shell

**R3-1. DESIGN.md dan token · berat**
- **File:** `DESIGN.md`, `PRODUCT.md`, `src/app/globals.css`, `src/app/globals.test.ts`, `src/app/fonts.ts`, `src/app/manifest.ts`, `docs/DECISIONS.md`
- **Langkah:** turunkan arah terpilih menjadi token warna, tipografi, jarak, radius, kedalaman, durasi, dan easing, lalu aturan komposisi, komponen, dan gerak per halaman. Putuskan alat gerak: CSS dan WAAPI lebih dulu, GSAP hanya bila perlu. Hapus prototipe setelah selesai. Token lama yang masih dipakai halaman lama dipertahankan sampai R7-2.
- **Selesai jika:** implementer bisa membangun halaman baru hanya dari DESIGN.md, dan test kontras memakai pasangan warna baru.

**R3-2. Komponen dasar · berat**
- **File:** `src/components/ui/**`, `src/app/[locale]/dev/ui/**`, `e2e/ui.spec.ts`
- **Langkah:** bangun ulang semua komponen shadcn sesuai DESIGN baru dengan semua state. Pertahankan Radix. Hapus komponen yang tidak dipakai.

**R3-3. Shell · berat**
- **File:** `src/components/layout/**` kecuali `consent-*`, `src/app/[locale]/layout.tsx`, `e2e/shell.spec.ts`
- **Langkah:** rancang ulang header, navigasi, menu ponsel, bahasa, tema, footer, grid, dan container. Uji safe area, tinggi layar ponsel, dan keyboard.

**R3-4. Blok halaman · berat**
- **File:** `src/components/blocks/**`, `src/app/[locale]/dev/blocks/**`
- **Langkah:** bangun blok yang dipakai minimal dua halaman saja, misalnya pembuka halaman, ajakan, daftar bukti, FAQ, prosa, dan diagram sistem. Diagram dirancang ulang dari data yang sama dan tetap punya padanan teks.

**Verifikasi R3:** `pnpm check && pnpm build`, axe di `/id/dev/ui` dan `/id/dev/blocks` pada kedua tema.

### R4. Beranda dan form

**R4-1. Beranda · berat**
- **File:** `src/app/[locale]/page.tsx` dan file di sampingnya, namespace `home`, `e2e/home.spec.ts`
- **Langkah:** bangun dari arah terpilih beserta geraknya. Urutan dan jumlah section bebas, selama pengunjung paham apa yang dikerjakan XYN, melihat bukti, dan bisa menghubungi.
- **Selesai jika:** user menyetujui, dan LCP di bawah 2,5 detik pada Lighthouse mobile.

**R4-2. Kontak dan form · berat, keamanan**
- **File:** `src/app/[locale]/contact/**`, `src/components/forms/*.tsx`, namespace `contact` dan `forms`, `e2e/{contact,forms}.spec.ts`
- **Langkah:** rancang ulang halaman kontak, `LeadForm`, dan `WaitlistForm` dengan semua state. `send.ts` dan logika pengiriman tidak berubah. Pakai `<select>` bawaan agar JS awal kembali di bawah 200 KB.
- **Selesai jika:** semua kasus sukses, validasi, 429, 503, offline, dan klik ganda tetap lulus.

### R5. Layanan, portofolio, bacaan

**R5-1. Layanan · berat**
- **File:** `src/app/[locale]/services/**`, namespace `services` dan `serviceDetail`, `e2e/services.spec.ts`

**R5-2. Portofolio · berat**
- **File:** `src/app/[locale]/work/**`, namespace `work` dan `workDetail`, `e2e/work.spec.ts`
- **Catatan:** peran founder tetap jelas di setiap studi kasus, dan nama klien tekstil tetap tidak ditulis.

**R5-3. Insight, FAQ, legal**
- **File:** `src/app/[locale]/{insights,faq,legal}/**`, namespace `insights`, `faq`, dan `legal`, `e2e/reading.spec.ts`
- **Catatan:** isi hukum tidak berubah. Anchor FAQ dan `noindex` legal tetap.

### R6. Tentang, ekosistem, halaman sistem

**R6-1. Tentang dan ekosistem · berat**
- **File:** `src/app/[locale]/{about,ecosystem}/**`, namespace `about` dan `ecosystem`, `e2e/about-ecosystem.spec.ts`
- **Catatan:** waitlist memakai `WaitlistForm` dari R4-2. Produk yang belum ada tetap ditulis "Direncanakan".

**R6-2. Halaman sistem**
- **File:** `src/app/[locale]/{error,not-found,opengraph-image}.tsx`, `src/app/global-error.tsx`, ikon, `src/components/layout/consent-*`, namespace `errors` dan `layout.consent`, `e2e/analytics.spec.ts`
- **Catatan:** logika izin analitik tidak berubah.

**Verifikasi R5 dan R6:** gerbang di README per halaman, lalu seluruh `pnpm e2e` setelah keduanya masuk.

### R7. Gerak dan pembersihan

**R7-1. Gerak lintas halaman · berat**
- **File:** `src/components/blocks/**`, `src/app/globals.css`, `src/app/[locale]/layout.tsx`, `e2e/{motion,transitions}.spec.ts`
- **Langkah:** transisi halaman, kesinambungan dari daftar ke detail, dan penyelarasan durasi serta easing. Periksa interupsi, tombol kembali, dan reduced motion.

**R7-2. Hapus sisa lama**
- **File:** `src/components/{sections,motion}/**`, `src/app/[locale]/dev/**`, `src/app/globals.css`, `messages/*.json`, `package.json`, `docs/ARCHITECTURE.md`
- **Langkah:** hapus komponen, token, key, halaman dev, dan dependency yang tidak dipakai lagi. Perbarui struktur folder di ARCHITECTURE.
- **Selesai jika:** tidak ada import ke `sections/` atau `motion/` lama, dan JS awal tiap halaman paling banyak 200 KB gzip.

### R8. QA dan gabung

**R8-1. Audit · berat, tiga auditor paralel:** (a) visual, copy, dan uji beda, (b) gerak dan layout shift, (c) aksesibilitas, data terburuk, dan ponsel. Semua halaman, kedua bahasa, kedua tema.

**R8-2. Perbaikan:** dikelompokkan menurut file, lalu diperiksa ulang oleh auditornya.

**R8-3. Gabung · langsung, butuh user:** `pnpm check && pnpm build && pnpm e2e`, Lighthouse mobile tiga kali pada beranda, satu detail, dan kontak, lalu pull request `redesign` ke `main` setelah izin user.
