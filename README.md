# xynhub.com

Website XYN (Extended Synaptic), software house dan konsultan IT di Surakarta, Indonesia. Dwibahasa ID dan EN.

**Status:** persiapan selesai, fondasi repo selesai, halaman belum dibangun. Posisi terbaru ada di [docs/STATE.md](docs/STATE.md).

## Dokumen

| Dokumen | Isi |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Panduan dan aturan untuk agent AI |
| [PRODUCT.md](PRODUCT.md) | Pengguna, tujuan, dan bukti yang tersedia |
| [DESIGN.md](DESIGN.md) | Design system dan animasi |
| [docs/PLAN.md](docs/PLAN.md) | Fase dan task |
| [docs/WORKFLOW.md](docs/WORKFLOW.md) | Cara kerja sesi dan sub-agent |
| [docs/STATE.md](docs/STATE.md) | Progres dan kebutuhan yang menunggu user |
| [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) | Stack, struktur, deployment, performa |
| [docs/CONTENT.md](docs/CONTENT.md) | Peta halaman dan batas klaim |
| [docs/API.md](docs/API.md) dan [openapi.yaml](docs/api/openapi.yaml) | Kontrak untuk mock dan backend |
| [docs/SECURITY.md](docs/SECURITY.md) | Ancaman, kontrol, checklist rilis |
| [docs/CICD.md](docs/CICD.md) | Pipeline, gerbang rilis, rollback |
| [docs/DECISIONS.md](docs/DECISIONS.md) | Keputusan dan alasannya |

## Memulai dengan Claude Code

Buka sesi baru di root repo, lalu ketik `/next-task`. Satu sesi mengerjakan satu wave, urutannya di [docs/PLAN.md](docs/PLAN.md).

Folder `tmp-dir/` berisi dokumen brand internal dan tidak masuk git. Simpan salinannya di tempat lain.

## Menjalankan lokal

Butuh Node.js 24 (minimal 22.13) dan pnpm 12.28.0, yang dikunci lewat `packageManager`.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Buka <http://localhost:3000>. `API_BASE_URL` kosong berarti data mock, jadi backend tidak diperlukan.

| Perintah | Fungsi |
| --- | --- |
| `pnpm check` | Lint, format, typecheck, unit test |
| `pnpm build` | Build produksi |
| `pnpm e2e` | Playwright terhadap hasil build. Jalankan `APP_ENV=test pnpm build` dan `pnpm exec playwright install chromium webkit` lebih dulu |
