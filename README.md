# xynhub.com

Website XYN (Extended Synaptic), software house dan konsultan IT di Surakarta, Indonesia. Dwibahasa ID dan EN.

**Status:** semua halaman dan kedua form sudah ditulis, belum dirilis. Posisi terbaru ada di [docs/STATE.md](docs/STATE.md).

## Dokumen

| Dokumen | Isi |
| --- | --- |
| [AGENTS.md](AGENTS.md) | Panduan dan aturan untuk agent AI |
| [PRODUCT.md](PRODUCT.md) | Pengguna, tujuan, dan bukti yang tersedia |
| [DESIGN.md](DESIGN.md) | Design system dan animasi |
| [docs/PLAN.md](docs/PLAN.md) | Wave dan task yang aktif |
| [docs/prompts/START.md](docs/prompts/START.md) | Prompt untuk memulai tiap wave redesign |
| [docs/RELEASE.md](docs/RELEASE.md) | Sisa rilis dan kebutuhan yang menunggu user |
| [docs/WORKFLOW.md](docs/WORKFLOW.md) | Cara kerja sesi dan sub-agent |
| [docs/STATE.md](docs/STATE.md) | Posisi terakhir dan log |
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

## Image Docker

Satu image untuk satu environment: halaman statis dan `NEXT_PUBLIC_*` ditentukan saat build. Contoh mode mock di lokal:

```bash
docker build -t xynhub-web:local \
  --build-arg APP_ENV=test \
  --build-arg SITE_URL=http://localhost:8080 \
  --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY=1x00000000000000000000AA .
echo TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA > deploy/web.env
WEB_IMAGE=xynhub-web:local docker compose -f deploy/compose.yaml -f deploy/compose.local.yaml up -d --wait
```

Buka <http://localhost:8080>.

Dengan backend asli, tambahkan `--build-arg API_BASE_URL=...` dan `--secret id=api_token,env=API_TOKEN`. Jangan memberi token lewat `--build-arg`. Perubahan token atau isi backend tidak membatalkan cache build, jadi tambahkan `--no-cache-filter build`.

Di server, isi `deploy/web.env` dan `deploy/tunnel.env` (contoh nama variabel ada di file `.example`), arahkan tunnel ke `http://caddy:8080`, lalu jalankan hanya `deploy/compose.yaml` dengan `WEB_IMAGE` berupa digest.
