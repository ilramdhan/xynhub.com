# Aturan bersama redesign (R1 sampai R8)

Setiap sesi redesign membaca file ini, lalu prompt wave-nya. Isi task ada di bagian R `docs/PLAN.md`. Untuk redesign, file ini menang atas `docs/WORKFLOW.md` bila berbeda.

## Cara memulai

Satu wave satu sesi baru. Prompt siap tempel untuk user ada di `docs/prompts/START.md`.

## Sub-agent driven

Sesi utama adalah orchestrator. Konteksnya dijaga tetap kecil supaya satu wave selesai dalam satu sesi.

1. Orchestrator hanya membaca STATE, bagian wave di PLAN, file ini, dan prompt wave. Riset, kode halaman, test, dan review dikerjakan sub-agent. Pengecualian: task bertanda **langsung**.
2. Task yang boleh paralel dikirim dalam satu pesan, maksimal tiga implementer, masing-masing `isolation: "worktree"` dan port sendiri (3101, 3102, 3103). Task berurutan menunggu hasil sebelumnya di-merge.
3. Pakai `subagent_type: "general-purpose"`. **berat** tanpa `model`, tanpa tanda `model: "sonnet"`. Jangan memakai Fable, kecuali user memintanya.
4. Sub-agent tidak mewarisi percakapan. Pakai template brief di WORKFLOW dan tambahkan "Blok wajib" di bawah.
5. Sub-agent menulis hasil panjang ke file dan hanya melaporkan maksimal 15 baris: hash commit, file, hasil verifikasi, hal yang belum beres.
6. Implementer tidak menilai pekerjaannya sendiri. Reviewer selalu sub-agent baru yang menerima diff dan teks task, bukan pendapat orchestrator.
7. Orchestrator menjalankan sendiri verifikasi akhir dan melihat screenshot. Laporan sub-agent bukan bukti.
8. `.design/` dan `tmp-dir/` tidak ada di worktree. Beri path absolut dari checkout utama.
9. Larangan membuka kode lama di blok wajib tidak berlaku untuk R1-2, R7-2, auditor R8, serta logika form pada R4-2.
10. Bila perbaikan gagal dua kali, berhenti dan laporkan ke user.

### Blok wajib di setiap brief implementer

```text
Ini redesign total. Jangan jadikan tampilan lama sebagai acuan, termasuk untuk "konsistensi".
Jangan membuka: screenshot lama, src/components/sections, src/components/motion, markup page.tsx lama, atau riwayat git DESIGN.md.
Kebutuhan data dan perilaku tiap halaman ada di docs/redesign/INVENTORY.md. Bila kurang, tanya orchestrator.
Pastikan `git rev-parse HEAD` sama dengan <base>. Bila berbeda, jalankan `git reset --hard <base>` di worktree ini saja.
Jalankan `cp .env.example .env.local && pnpm install --frozen-lockfile`. Pakai port <port>. Commit di branch worktree.
Muat hanya skill ini: <maksimal tiga>. Bila skill bertentangan dengan DESIGN.md, ikuti DESIGN.md.
Laporan maksimal 15 baris.
```

## Yang dirombak dan yang tetap

| Dirombak dari nol | Tetap |
| --- | --- |
| Komposisi, grid, hierarki, dan urutan section semua halaman | URL, slug, anchor, dan dua bahasa |
| Header, footer, menu, semua komponen visual | Kontrak API, mock, `src/server/**`, `src/app/api/**` |
| Token warna netral, tipografi, jarak, radius, bayangan | Biru `#005FFF`, nama XYN, tagline |
| Seluruh gerak dan interaksi | Logika form, Turnstile, analitik, CSP, SEO, JSON-LD |
| Panjang dan susunan copy, selama faktanya sama | Batas klaim di `docs/CONTENT.md` |

Penolakan user yang masih berlaku: bentuk dua chevron `> <` (D-34) dan Syne tebal untuk judul (D-30). Batas yang tidak bisa ditawar: WCAG 2.2 AA, reduced motion, konten terbaca tanpa JavaScript, dan anggaran performa di ARCHITECTURE.

## Pembagian skill

Semua skill terpakai, tetapi tidak dimuat bersamaan. Maksimal tiga per sub-agent, karena memuat semuanya menghabiskan konteks dan instruksinya bertabrakan.

| Peran | Skill |
| --- | --- |
| Riset | `ui-research`, `ui-ux-pro-max` (`--domain ux`, `landing`), `awesome-design-md` |
| Arah visual | `prototype`, ditambah satu per arah: `apple-design`, `design-taste-frontend`, atau `bencium-innovative-ux-designer` |
| Design system | `impeccable` (document), `tailwind-4-docs`, `ui-ux-pro-max` |
| Komponen | `shadcn`, `emil-design-eng`, `vercel-composition-patterns` |
| Shell dan navigasi | `apple-design`, `emil-design-eng`, `mobile-native` |
| Halaman | `frontend-design`, `impeccable` (shape, `reference/craft-floor.md`), dan satu skill khusus task |
| Gerak | `emil-design-eng`, `choreograph`, `gestures`, `gsap-core`, `gsap-scrolltrigger`, `vercel-react-view-transitions` |
| Review visual | `impeccable` (critique, audit), `web-design-guidelines`, `design-taste-frontend` (`copy-tells.md`) |
| Review gerak | `improve-animations` (`review`, `interrupt`, `performance`) |
| Review ketahanan | `break-ui`, `fix-layout-shift`, `accessibility` |
| Penutup | `learn-taste` |

`prototype`, `pick-ui-library`, dan `learn-taste` tidak bisa dipanggil lewat Skill tool. Baca `.claude/skills/<nama>/SKILL.md` langsung. `ui-ux-pro-max` dipakai tanpa `--persist`.

## Git

- Semua wave bekerja di branch integrasi `redesign`, dibuat dari `main` pada R1. `main` tetap memuat situs lama yang utuh sampai R8.
- Orchestrator merge worktree satu per satu ke `redesign`, menjalankan `pnpm check` setelah tiap merge, lalu menghapus worktree yang dibuat sesi itu.
- Implementer commit di worktree-nya dan orchestrator commit di `redesign`. Push, pull request, dan merge ke `main` selalu meminta izin user di akhir wave.
- Catat hash awal wave di STATE sebagai base review.

## Masa transisi

- Blok halaman baru ditulis di `src/components/blocks/`. Folder lama `sections/` dan `motion/` dibiarkan agar halaman yang belum dikerjakan tetap bisa dibuild, lalu dihapus di R7. Kode baru tidak mengimpor keduanya.
- `ui/` dan `layout/` diganti di tempat. Nama export yang masih dipakai halaman lama dipertahankan sampai R7.
- Halaman yang belum dikerjakan boleh terlihat rusak di `redesign`. Halaman itu tetap harus bisa dibuild.
- Tiap task memperbarui spec e2e halamannya sendiri. Pemeriksaan tampilan lama boleh diganti. Pemeriksaan form, keamanan, SEO, analitik, bahasa, dan aksesibilitas tidak boleh dilemahkan.
- Spec halaman yang belum dikerjakan boleh gagal karena tampilan, dan dicatat di STATE. Mulai akhir R6 semua spec harus lulus.

## Gerbang setiap task UI

- [ ] `pnpm check && pnpm build`, dan spec e2e halaman itu lulus
- [ ] Screenshot 390, 768, 1024, 1440, kedua tema, ID dan EN, dilihat langsung. Tanpa scroll horizontal di 320
- [ ] **Uji beda:** reviewer, dan hanya reviewer, membandingkan dengan screenshot lama di `.design/old/`. Bila kerangkanya masih sama dan hanya warna, font, atau jaraknya yang berubah, task gagal
- [ ] Gerbang anti-slop di WORKFLOW
- [ ] `improve-animations review` menghasilkan Approve bila ada gerak
- [ ] Keyboard, reduced motion, dan teks 200% di 320px

## Menutup wave

1. Perbarui STATE: status wave, log dengan bukti, catatan untuk wave berikutnya, dan wave aktif baru. Hapus catatan yang sudah tidak berlaku, dan simpan log dua wave terakhir saja.
2. Laporkan ke user: hasil, yang belum beres, dan nama wave berikutnya, dengan rujukan ke `docs/prompts/START.md`. Minta izin push.
3. Berhenti. Jangan melanjutkan ke wave berikutnya.
