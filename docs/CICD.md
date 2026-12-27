# CI/CD

Prinsip: commit yang sama diuji lalu dirilis, pull request tidak pernah melihat secret, dan rollback tidak butuh build ulang.

## Alur

```text
branch ─> pull request ─> CI + preview Vercel ─> smoke preview ─> squash merge
                                                                     │
main ─> CI + build produksi Vercel ─> Deployment Checks menahan domain
                                          │ ci-ok hijau
                                          └─> xynhub.com ─> smoke produksi
```

Hanya ada satu branch panjang: `main`. Tidak ada branch `develop` atau `staging`, karena setiap pull request sudah punya preview.

## Workflow

| File | Pemicu | Isi | Secret | Task |
| --- | --- | --- | --- | --- |
| `ci.yml` | `pull_request`, push `main` | `quality`, `build-e2e`, `security`, `ci-ok`. Ditambah `lighthouse` (P7) dan `docker` (P6) | Tidak ada | P0-3 |
| `smoke.yml` | `repository_dispatch` tipe `vercel.deployment.success` | Playwright `@smoke` ke URL deployment | Bypass proteksi preview | P6-3 |
| `scheduled.yml` | Mingguan, manual | Audit dependency. Scan ulang image terakhir setelah P6-5 | Tidak ada | P6-3 |
| `release-image.yml` | Manual, hanya dari `main` | Build, scan, push image ke GHCR | Token API saat build | P6-5 |

### Job di `ci.yml`

| Job | Isi | Gagal bila |
| --- | --- | --- |
| `quality` | `pnpm check`, `api:lint`, `api:gen` lalu `git diff --exit-code` | Ada error, atau kode generated tidak sinkron |
| `build-e2e` | `pnpm build`, lalu Playwright dan axe pada hasil build yang sama | Test gagal. Trace dan laporan diunggah, disimpan 7 hari |
| `security` | `actionlint`, `zizmor`, gitleaks CLI, `pnpm audit --prod --audit-level high`, analisis statis | Temuan tinggi |
| `docker` | Build tanpa push, container dijalankan, `/api/health` dicek, image dipindai | Tidak sehat, atau ada CVE kritis yang sudah punya perbaikan |
| `lighthouse` | Anggaran di ARCHITECTURE, median tiga run | Melewati anggaran |
| `ci-ok` | `if: always()`, memeriksa hasil semua job | Ada job yang bukan `success` |

Hanya `ci-ok` yang dijadikan required check. Menambah job tidak perlu mengubah pengaturan GitHub atau Vercel. Job yang dilewati juga dihitung gagal, supaya tidak ada celah lolos.

Analisis statis memakai CodeQL bila repo publik. Untuk repo privat, CodeQL memerlukan lisensi GitHub Code Security, jadi pakai Semgrep CLI. Gitleaks dipakai sebagai CLI karena action-nya meminta lisensi untuk akun organisasi.

## Aturan keamanan workflow

1. `permissions: {}` di tingkat workflow, lalu izin minimum per job. Umumnya hanya `contents: read`.
2. Semua action dikunci ke SHA 40 karakter dengan komentar versi. Binary CLI diunduh dengan versi dan checksum tetap.
3. Tidak memakai `pull_request_target`, `workflow_run`, atau `issue_comment`.
4. Nilai dari event masuk lewat `env:`, tidak pernah `${{ }}` langsung di dalam `run:`.
5. `actions/checkout` memakai `persist-credentials: false`.
6. Setiap job punya `timeout-minutes`. `concurrency` membatalkan run lama hanya pada pull request, bukan pada `main`.
7. `pnpm install --frozen-lockfile`. Script install dependency hanya jalan untuk paket yang diizinkan di `pnpm-workspace.yaml`. `minimumReleaseAge: 1440` (menit) menahan versi yang terbit kurang dari sehari.
8. Workflow yang memakai secret tidak menjalankan kode dari pull request. `smoke.yml` men-checkout `main` tanpa `ref` dan mengujinya hanya terhadap URL yang cocok dengan pola deployment proyek ini. Pola itu tidak membuktikan kepemilikan, tetapi payload hanya bisa dikirim pemegang akses tulis ke repo. Jangan memakai `deployment_status`, dan jangan menyalin contoh Vercel yang men-checkout `client_payload.git.sha`, karena keduanya menjalankan kode pull request bersama secret.
9. Tidak memakai self-hosted runner.

## Dependency

`.github/dependabot.yml` mingguan untuk npm, GitHub Actions, dan Docker, dengan minor dan patch digabung dalam satu pull request. Versi baru ditahan 7 hari (`cooldown`), kecuali update keamanan. Docker ditambahkan pada P6-2. Tahan versi berikut sampai DECISIONS berubah:

| Paket | Batas | Alasan |
| --- | --- | --- |
| `typescript` | `<6.1` | `typescript-eslint` |
| `eslint` | `<10` | Plugin bawaan `eslint-config-next` belum mendukung 10 |
| `@types/node` | 24.x | Mengikuti runtime |

Tidak ada auto-merge. Setiap update melewati CI yang sama.

## Gerbang rilis

| Gerbang | Repo publik, atau privat dengan paket berbayar | Repo privat di GitHub Free |
| --- | --- | --- |
| `main` hanya lewat pull request | Ruleset, `ci-ok` wajib, tanpa force push | Tidak tersedia. Mengandalkan disiplin |
| Domain produksi | Vercel Deployment Checks mewajibkan `ci-ok` | Sama |

Vercel Deployment Checks menahan domain produksi sampai check lulus, sehingga kode rusak di `main` tidak sampai ke pengunjung pada kedua kasus: <https://vercel.com/docs/deployment-checks>.

Jangan mengandalkan required reviewers pada GitHub Environments. Untuk repo privat fitur itu butuh Enterprise. Ruleset tidak mewajibkan approval selama pengembangnya satu orang, karena pembuat pull request tidak bisa menyetujui miliknya sendiri.

## Vercel

- Integrasi Git milik Vercel yang membuat deployment. Tidak ada `VERCEL_TOKEN` di GitHub.
- Env dipisah: Preview memakai `APP_ENV=preview`, mock dengan `ALLOW_MOCK_WRITES=true`, dan test key Turnstile. Production memakai `APP_ENV=production` dan nilai asli.
- Setel `ENABLE_EXPERIMENTAL_COREPACK=1` di semua environment. Tanpa itu Vercel memilih pnpm 9 atau 10 dari versi lockfile. Pastikan log build menulis 12.28.0.
- Preview dilindungi Deployment Protection dan tidak diindeks.
- **Rollback:** Instant Rollback di Vercel, lalu perbaiki lewat pull request. Setelah rollback, domain produksi tidak otomatis mengikuti deployment baru sampai rollback dibatalkan.

## Server sendiri

Aktif hanya bila jalur ini dipilih. Image dan compose tetap diuji di CI sejak P6.

1. `release-image.yml` membuild untuk produksi dengan `API_BASE_URL` yang sama seperti saat runtime, memindai, lalu mendorong ke GHCR dengan tag SHA commit. SBOM dan provenance BuildKit disertakan.
2. Server menjalankan `deploy/deploy.sh <digest>`. Script menerima digest `sha256:`, bukan tag.
3. Script mengganti `web-a`, menunggu sehat, lalu `web-b`. Bila tidak sehat, replika itu kembali ke digest sebelumnya dan script berhenti.
4. Digest yang aktif dan sebelumnya disimpan di server. **Rollback:** `deploy/deploy.sh --rollback`.

Awalnya script dijalankan operator di server, sehingga GitHub tidak memegang akses ke server. Bila perlu otomatis, tambahkan SSH lewat Cloudflare Access dengan key yang hanya boleh menjalankan script itu.

## Kegagalan dan notifikasi

- CI merah di `main` adalah prioritas pertama. Perbaiki atau revert sebelum task lain.
- Test yang kadang gagal diperbaiki atau dihapus. Retry Playwright maksimal satu di CI, dan hasilnya dilaporkan.
- Smoke produksi gagal: rollback dulu, cari penyebab kemudian.
- Uptime dipantau dari luar pada `/api/health` dan `/id`.
