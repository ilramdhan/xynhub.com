# Alur kerja sesi AI

Satu alur untuk semua sesi. Tujuannya: sesi baru bisa melanjutkan hanya dari isi repo, tanpa riwayat percakapan.

## Peran

| Peran | Tugas | Model |
| --- | --- | --- |
| Orchestrator (sesi utama) | Memilih task, menulis brief, menjalankan verifikasi akhir, memperbarui STATE | Model sesi |
| Implementer (sub-agent) | Mengerjakan satu task | Sesuai tanda task, lihat tabel di bawah |
| Reviewer (sub-agent baru) | Memeriksa diff terhadap task dan aturan, tidak menulis kode | Model sesi, atau Fable bila task bertanda **review fable** |

### Memilih model saat dispatch

User sudah mengizinkan Fable untuk task yang ditandai. Orchestrator langsung memakainya tanpa bertanya lagi.

| Tanda di PLAN | Parameter Agent tool |
| --- | --- |
| Tanpa tanda | `model: "sonnet"` |
| **berat** | Tanpa `model`, sehingga mengikuti model sesi |
| **fable** | Implementer `model: "fable"` |
| **review fable** | Implementer sesuai tanda lain, reviewer `model: "fable"` |
| **langsung** | Tidak ada sub-agent. Orchestrator mengerjakan sendiri karena lebih murah daripada menulis brief |

- Selalu pakai `subagent_type: "general-purpose"`. Tipe `fork` mengabaikan `model`.
- Jangan memakai Fable di luar task yang ditandai. Bila task lain gagal dua kali dengan penyebab yang tidak jelas, usulkan Fable ke user.
- Bila Fable tidak tersedia, pakai model sesi dan catat di log STATE.
- Jangan mengatur `effort` kecuali user memintanya.

## Urutan satu sesi

1. **Orientasi.** Baca `docs/STATE.md`, tabel wave dan task wave aktif di `docs/PLAN.md`, dan `git status`. Jika ada perubahan yang belum di-commit dan tidak dijelaskan STATE, tanya user. Buat branch `wave/<nomor>` dari `main` terbaru dan catat hash awalnya di STATE sebagai base review.
2. **Baseline.** Jalankan `pnpm check` (setelah P0). Jika merah sebelum Anda mulai, itu yang diperbaiki dulu.
3. **Kerjakan.** Kirim satu implementer per task, paralel sesuai wave. Ikuti bagian "Menjalankan paralel".
4. **Verifikasi.** Orchestrator menjalankan sendiri verifikasi pada task. Laporan sub-agent bukan bukti.
5. **Review.** Satu reviewer untuk setiap task yang mengubah tampilan dan setiap task bertanda **keamanan**. Task lain direview bersama, sekali per wave. Jalankan `git add -N .` dulu agar file baru terlihat di diff. Beri reviewer diff dan teks task, bukan pendapat Anda.
6. **Perbaiki** temuan yang terbukti, lalu verifikasi ulang.
7. **Catat.** Perbarui `docs/STATE.md` setiap task selesai, bukan di akhir sesi. Keputusan baru masuk `docs/DECISIONS.md`.
8. **Tutup wave.** Bila user mengizinkan push, buka satu pull request per wave dan merge setelah `ci-ok` hijau. Laporkan hasil, lalu berhenti.

## Menjalankan paralel

Satu terminal per wave. Paralel terjadi lewat sub-agent, bukan lewat beberapa sesi Claude di folder yang sama.

1. Orchestrator memasang dependency satu wave, lalu commit di branch wave. Hash commit itu menjadi `<base>`.
2. Kirim implementer dalam satu pesan, masing-masing dengan `isolation: "worktree"`. Maksimal tiga sekaligus.
3. Tambahkan ke brief: "Pastikan `git rev-parse HEAD` sama dengan `<base>`. Bila berbeda, jalankan `git reset --hard <base>` di worktree ini saja. Jalankan `pnpm install --frozen-lockfile`. Pakai port `<port>`. Commit hasil di branch worktree dan laporkan nama branch serta hash-nya."
4. Beri port berbeda untuk setiap implementer, misalnya 3101, 3102, 3103.
5. `tmp-dir/` tidak ada di worktree. Beri path absolut dari checkout utama.
6. Orchestrator merge satu per satu ke branch wave dan menjalankan verifikasi setelah setiap merge. Konflik diselesaikan orchestrator.
7. Hapus worktree setelah hasilnya masuk. Hapus hanya worktree yang dibuat sesi ini.

Task tunggal atau berurutan dikerjakan langsung di branch wave tanpa worktree.

## Template brief implementer

```text
Kerjakan task <ID> di repo <path absolut>.

Baca dulu: AGENTS.md, bagian <ID> di docs/PLAN.md, dan <dokumen dari kolom "Baca" pada task>.
Skill yang dipakai: <nama>. Jika skill bertentangan dengan DESIGN.md, ikuti DESIGN.md.

Keadaan sekarang: <file relevan yang sudah ada dan keputusan yang belum tertulis di dokumen>
Boleh diubah: <daftar file dari task>
Jangan: menambah dependency, mengubah kontrak API, mengubah docs/STATE.md, push, atau mengerjakan task lain. Commit hanya bila Anda bekerja di worktree.

Selesai jika: <kriteria dari task>
Verifikasi yang harus dijalankan: <perintah dari task>

Laporkan: file yang berubah, output verifikasi, hal yang tidak bisa dipenuhi, dan temuan di luar scope.
```

## Template brief reviewer

```text
Review diff `git diff <base> -- <file task>` di <path absolut> untuk task <ID di docs/PLAN.md>.
Baca AGENTS.md, .claude/rules/, dan teks task tersebut. Jangan mengubah file.
Cari: kriteria yang belum terpenuhi, bug, pelanggaran aturan, dan masalah keamanan atau aksesibilitas.
Untuk tiap temuan sebutkan file:baris, skenario gagalnya, dan tingkat keparahan.
Jangan melaporkan selera. Jika tidak ada temuan, katakan begitu.
```

## Jalur desain UI

Semua task yang mengubah tampilan melewati lima tahap ini. Setiap skill punya satu peran, sehingga semuanya terpakai tanpa saling menimpa.

| Tahap | Skill | Hasil |
| --- | --- | --- |
| 1. Rencana | `frontend-design`, `impeccable` (shape), `ui-ux-pro-max` (`--domain ux`, `landing`) | Rencana singkat: tugas halaman, komposisi tiap section, momen, dan apa yang akan terlihat generik lalu diganti |
| 2. Eksplorasi, hanya P3-0 | `bencium-innovative-ux-designer`, `design-taste-frontend` (`layout-v4.md`, `sections.md`), `awesome-design-md` (Apple) | Tiga arah untuk dipilih user |
| 3. Bangun | `shadcn`, `tailwind-4-docs`, `emil-design-eng`, `apple-design`, `vercel-composition-patterns`, `impeccable` (`reference/craft-floor.md`) | Kode |
| 4. Gerak | `animate`, `choreograph`, `gsap-core`, `gsap-scrolltrigger`, `vercel-react-view-transitions`, `threejs-react-three-fiber` | Hanya efek yang ada di DESIGN |
| 5. Periksa | `impeccable` (critique, audit, detector), `web-design-guidelines`, `accessibility`, `review-animations`, `animation-performance`, `design-taste-frontend` (`copy-tells.md`), `bencium-controlled-ux-designer` | Temuan dengan file dan baris |

Aturan pemakaian:

1. Orchestrator mengerjakan tahap 1 dan memasukkan rencananya ke brief. Implementer memuat maksimal tiga skill yang disebut di task. Memuat semuanya sekaligus menghabiskan konteks dan membuat instruksi bertabrakan.
2. Tahap 5 dikerjakan reviewer terpisah yang tidak melihat alasan implementer.
3. `DESIGN.md` menang atas semua skill. Jika sebuah skill benar dan `DESIGN.md` salah, ubah `DESIGN.md` dulu dan catat di DECISIONS.
4. Skill Bencium meminta persetujuan untuk setiap keputusan. Di sini `DESIGN.md` adalah persetujuannya, jadi tanya user hanya untuk hal yang belum diputuskan.
5. `ui-ux-pro-max` akan mengusulkan palet dan font sendiri. Abaikan, karena keduanya ditetapkan brand. Jangan pakai `--persist`.
6. `review-animations` tidak bisa dipanggil lewat Skill tool. Baca `.claude/skills/review-animations/SKILL.md` dan `STANDARDS.md`.
7. Rekomendasi `apple-design` soal library Motion dan font sistem tidak dipakai. Prinsip respons, interupsi, dan asal gerak dipakai.

### Gerbang anti-slop

Task UI belum selesai sebelum semua ini lulus:

- [ ] Tidak ada satu pun larangan pada tabel "Ciri AI slop" di `DESIGN.md`
- [ ] `~/.claude/skills/impeccable/scripts/impeccable detect --json src` tanpa temuan yang belum dijelaskan
- [ ] Uji tukar: ganti nama XYN dengan software house lain. Bila hero, studi kasus, atau copy masih cocok, bagian itu belum selesai
- [ ] Uji hapus: sebutkan satu elemen yang bisa dibuang tanpa kehilangan makna, lalu buang
- [ ] Setiap animasi ada di `DESIGN.md` dan punya alasan
- [ ] Screenshot dilihat langsung, bukan hanya test yang lulus
- [ ] Laporan task menyebut skill yang dipakai dan apa yang berubah karenanya

## Pemeriksaan UI

Setiap task yang mengubah tampilan diperiksa di browser sungguhan:

- Lebar 390, 768, 1024, dan 1440. Tidak ada scroll horizontal halaman pada 320.
- Light dan dark. Locale `id` dan `en`.
- Reduced motion aktif. Navigasi keyboard penuh.
- Screenshot dibandingkan dengan `DESIGN.md` dan halaman yang sudah jadi.
- Gerbang anti-slop di atas.

## Skill di luar UI

| Pekerjaan | Skill |
| --- | --- |
| Kode Next.js dan React | `nextjs-app-router-patterns`, `vercel-react-best-practices` |
| Test | `playwright-best-practices` |
| Keamanan | `security-review`, `github-actions-hardening`, `supply-chain-risk-auditor` |
| Docker | `multi-stage-dockerfile` |
| SEO | `seo`, `schema` |
| API library | `find-docs` |

Jangan pakai di repo ini:
- `frontend`, `feature`, `feature-flow`, `backend`, `proto`, `infra`: khusus workspace GoApps.
- Gate dan `system.css` dari `design-taste-frontend`: mengasumsikan kit miliknya, bukan Tailwind dan shadcn.

Skill di `.claude/skills/` ikut di repo, sumbernya dicatat di `THIRD_PARTY.md`. Skill lain terpasang di level user. Bila tidak tersedia di suatu mesin, ikuti `DESIGN.md` dan gerbang di atas, lalu sebutkan skill yang terlewat di laporan.

Tidak dipakai: Vercel React Native (bukan aplikasi mobile), Theme Factory dan Canvas Design (untuk slide dan poster), serta skill Figma (tidak ada file Figma). AccessLint opsional, karena `accessibility` dan axe sudah mencakup pemeriksaan yang sama dan plugin itu menjalankan server MCP lewat `npx`.
