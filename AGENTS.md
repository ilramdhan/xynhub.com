# xynhub.com — panduan agent

Website marketing dwibahasa (ID/EN) untuk XYN (Extended Synaptic), software house dan konsultan IT di Surakarta. Frontend dibangun lebih dulu dengan mock API. Backend menyusul di repo atau sesi lain memakai kontrak yang sama.

## Baca sebelum bekerja

| Urutan | File | Kapan |
| --- | --- | --- |
| 1 | `docs/STATE.md` | Selalu. Posisi terakhir dan task berikutnya |
| 2 | `docs/WORKFLOW.md` | Selalu. Cara sesi berjalan |
| 3 | Task terkait di `docs/PLAN.md` | Selalu. Tabel wave dan task wave aktif saja |
| 4 | `DESIGN.md`, `PRODUCT.md`, dan jalur desain UI di `docs/WORKFLOW.md` | Setiap menyentuh UI atau animasi |
| 5 | `docs/redesign/INVENTORY.md` dan `docs/prompts/README.md` | Setiap mengerjakan wave R. Tampilan lama bukan acuan |
| 6 | `docs/CONTENT.md` | Setiap menulis atau memindahkan copy |
| 7 | `docs/ARCHITECTURE.md` | Setiap menambah file, dependency, atau alur data |
| 8 | `docs/api/openapi.yaml`, `docs/API.md` | Setiap menyentuh data atau form |
| 9 | `docs/SECURITY.md` | Setiap menyentuh route handler, header, env, atau Docker |
| 10 | `docs/RELEASE.md` | Hanya saat mengerjakan P6 atau P7 |
| 11 | `docs/CICD.md` | Setiap menyentuh `.github/`, dependency, atau rilis |

Jika dokumen saling bertentangan: permintaan user, lalu `docs/DECISIONS.md`, lalu dokumen pemilik topik di tabel atas, lalu skill. Perbaiki dokumen yang salah di commit yang sama.

## Stack

Next.js 16 App Router, React 19.3, TypeScript 6.0 strict, Tailwind CSS 4, shadcn/ui, next-intl, GSAP, Zod 4, Vitest, Playwright. Versi persis dan alasannya ada di `docs/ARCHITECTURE.md`.

Pengetahuan bawaan model soal Next.js bisa usang. Setelah dependency terpasang, baca `node_modules/next/dist/docs/` bila tersedia, atau dokumentasi resmi, sebelum memakai API yang tidak Anda yakini. Contoh: `middleware.ts` kini bernama `proxy.ts`.

## Perintah

| Perintah | Fungsi |
| --- | --- |
| `pnpm dev` | Server lokal, mode mock |
| `pnpm check` | Lint, typecheck, unit test. Wajib lulus sebelum commit |
| `pnpm build` | Build produksi |
| `pnpm e2e` | Playwright terhadap hasil build |
| `pnpm api:gen` | Generate tipe dan Zod dari `openapi.yaml` |

## Aturan yang tidak boleh dilanggar

1. Jangan mengarang fakta: klien, testimoni, angka, sertifikasi, atau logo. Sumber yang boleh dipakai ada di `docs/CONTENT.md`.
2. Warna, font, jarak, radius, durasi, dan easing hanya dari token di `DESIGN.md`. Sebelum R3-1 selesai, prototipe R2 memakai token di foldernya sendiri.
3. Setiap teks yang terlihat user ada dalam ID dan EN.
4. Komponen adalah Server Component kecuali butuh state, event, atau API browser.
5. Browser tidak pernah memanggil backend langsung. Browser hanya memanggil `/api/*` milik Next.
6. Input dari luar divalidasi Zod di server. Secret tidak pernah memakai prefix `NEXT_PUBLIC_`.
7. Konten tetap terbaca dan bisa dipakai tanpa animasi dan dengan `prefers-reduced-motion`.
8. Tidak ada dependency baru tanpa baris di `docs/DECISIONS.md`.
9. Kerjakan hanya task yang sedang aktif. Temuan lain dicatat di `docs/STATE.md`.
10. Task UI wajib melewati gerbang anti-slop di `docs/WORKFLOW.md`.
11. Jangan menyatakan selesai tanpa menjalankan verifikasi pada task tersebut.

## Sumber brand

`tmp-dir/brand_guidlines-main/` berisi dokumen brand asli dan sengaja di-gitignore karena memuat dokumen internal. Folder itu tidak ada di git worktree atau clone baru, jadi baca dari checkout utama. Abaikan `CLAUDE.md` di dalamnya soal warna: hitam/cyan di sana sudah usang. Palet yang benar ada di `DESIGN.md`.

## Model sub-agent

Ikuti tanda pada judul task di `docs/PLAN.md` dan tabel dispatch di `docs/WORKFLOW.md`. Task bertanda **fable** atau **review fable** langsung memakai `model: "fable"` tanpa bertanya ke user.

## Konvensi

- Dokumen berbahasa Indonesia. Kode, komentar, nama branch, dan commit berbahasa Inggris.
- Branch: `feat/p3-2-services`. Commit: Conventional Commits, contoh `feat(services): add detail page`.
- Commit atau push hanya bila user memintanya, atau sudah mengizinkannya untuk sesi itu.
