# Deployment

Runbook dua jalur. Alur rilis ada di `docs/CICD.md`, kontrol keamanan di `docs/SECURITY.md`, arti tiap variabel di `docs/ARCHITECTURE.md` (Environment). Aturan yang mengikat ada di `src/config/env.ts`.

Label pelaku: **[User]** dikerjakan user di dashboard. **[Agent]** boleh dikerjakan agent di repo. **[Izin]** hanya setelah user menyetujui secara eksplisit. Nama menu mengikuti dokumentasi resmi pada Desember 2026. Bila dashboard berbeda, periksa di dashboard.

## Keadaan awal

Dibaca lewat DNS dan HTTP pada 27 Desember 2026, periksa ulang sebelum dipakai:

- Nameserver `xynhub.com` di Cloudflare.
- `xynhub.com` menuju Vercel dan menayangkan **situs lama** (aplikasi Vite), dari proyek Vercel lain.
- `www.xynhub.com` di-proxy Cloudflare lalu dialihkan ke apex oleh Vercel, berbeda dari D-11 (DNS only).
- `_vercel.xynhub.com` berisi TXT verifikasi untuk apex, `api`, dan `admin`. **Jangan dihapus**, dan jangan menyentuh record `api` atau `admin`.

Karena itu repo ini memakai **proyek Vercel baru**. Domain asli baru dipindahkan saat rilis, dan proyek lama tidak dihapus.

## Jalur Vercel

### Paket

Paket Hobby hanya untuk pemakaian pribadi atau non-komersial ([Terms of Service](https://vercel.com/legal/terms), bagian 4). Situs perusahaan butuh **Pro**. Harga ada di <https://vercel.com/pricing>. Di Hobby, Instant Rollback juga hanya bisa ke deployment sebelumnya.

### Urutan pertama kali

1. **[Agent]** Pastikan `engines.node` di `package.json` tetap `24.x`. Nilai itu mengalahkan pengaturan di dashboard, dan rentang terbuka seperti `>=22` membuat Vercel memilih Node 26 ([Node.js di Vercel](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)).
2. **[User]** Buat akun atau team Vercel berpaket Pro. Repo milik akun GitHub pribadi hanya bisa diimpor oleh pemilik repo ([sumber](https://vercel.com/docs/git/vercel-for-github#missing-git-repository)).
3. **[User]** Buat database Upstash dan widget Turnstile (lihat di bawah).
4. **[User]** **New Project**, pilih repo ini, preset Next.js ([sumber](https://vercel.com/docs/git#deploying-a-git-repository)). Build pertama gagal karena env belum ada. Itu wajar.
5. **[User]** **Settings > Environment Variables**: centang [**Enable access to System Environment Variables**](https://vercel.com/docs/environment-variables/system-environment-variables#enable-system-environment-variables). **Wajib.** Tanpa `VERCEL_ENV`, `env.ts` tidak bisa menolak `APP_ENV` atau `CLIENT_IP_SOURCE` yang salah di produksi.
6. **[User]** Isi env sesuai tabel, pilih **uji.xynhub.com** sebagai `SITE_URL` produksi untuk sementara, lalu redeploy.
7. **[User]** Pasang Deployment Protection (lihat di bawah). Biarkan **Git Fork Protection** aktif, karena repo publik ([sumber](https://vercel.com/docs/git#deploying-forks-of-public-git-repositories)).
8. **[User]** Pasang Deployment Checks `ci-ok` (lihat di bawah).
9. **[User]** Tambahkan domain uji `uji.xynhub.com`: **Settings > Domains > Add Existing**, lalu buat record CNAME persis seperti yang ditampilkan, **DNS only** di Cloudflare ([sumber](https://vercel.com/docs/domains/working-with-domains/add-a-domain)). Apex tidak tersentuh. Domain ini publik dan bisa diindeks selama `APP_ENV=production`, jadi hapus segera setelah rilis.
10. **[User + Agent]** Jalankan [Uji wajib](#uji-wajib-sebelum-domain-asli) dan checklist rilis di `docs/SECURITY.md` terhadap `uji.xynhub.com` dan satu URL preview.

    ```bash
    E2E_BASE_URL=https://uji.xynhub.com E2E_APP_ENV=production pnpm e2e --project=chromium-desktop
    ```

    Untuk URL preview pakai `E2E_APP_ENV=preview` dan isi `VERCEL_AUTOMATION_BYPASS_SECRET` lewat environment, jangan diketik di perintah.

11. **[Izin]** [Pindahkan domain](#pemindahan-domain).

### Environment variables

Tipe **Secret** tidak bisa dibaca lagi setelah disimpan, **Config** bisa ([sumber](https://vercel.com/docs/environment-variables/sensitive-environment-variables)). Perubahan env hanya berlaku pada deployment baru, jadi selalu **redeploy** ([sumber](https://vercel.com/docs/environment-variables)).

| Variabel | Preview | Production | Tipe |
| --- | --- | --- | --- |
| `APP_ENV` | `preview` | `production` | Config |
| `SITE_URL` | `https://<proyek>.vercel.app` | `https://xynhub.com` (saat latihan `https://uji.xynhub.com`) | Config |
| `ENABLE_EXPERIMENTAL_COREPACK` | `1` | `1` | Config |
| `CLIENT_IP_SOURCE` | `vercel` | `vercel` | Config |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Test key dari `.env.example` | Site key widget | Config |
| `TURNSTILE_SECRET_KEY` | Test secret dari `.env.example` | Secret widget | **Secret** |
| `UPSTASH_REDIS_REST_URL` | Kosong | URL database | Config |
| `UPSTASH_REDIS_REST_TOKEN` | Kosong | Token standar (bukan read-only) | **Secret** |
| `ALLOW_MOCK_WRITES` | `true` | Tidak dipasang | Config |
| `API_BASE_URL` | Kosong | Kosong sampai backend siap | Config |
| `API_TOKEN` | Kosong | Wajib bila `API_BASE_URL` terisi | **Secret** |
| `NEXT_PUBLIC_GA_ID` | Kosong | Kosong sampai syarat di `docs/RELEASE.md` (U9) terpenuhi | Config |

- Corepack: log build harus menulis pnpm 12.28.0 ([sumber](https://vercel.com/docs/builds/configure-a-build#corepack)).
- Selama `API_BASE_URL` kosong, form produksi menjawab `503` setelah lolos semua pemeriksaan (D-09).
- **Host preview berubah-ubah.** Pemeriksaan `Origin` membandingkan dengan header `Host`, jadi berjalan di host mana pun. Yang memakai `SITE_URL` adalah pencocokan hostname Turnstile. Jawaban test secret melewati pencocokan itu di luar produksi, jadi preview berjalan dengan nilai di tabel.
- Menguji secret asli di preview: buat env khusus branch ([sumber](https://vercel.com/docs/environment-variables#preview-environment-variables)) berisi `SITE_URL` = URL branch (`https://<proyek>-git-<branch>-<scope>.vercel.app`) dan key widget uji, daftarkan host itu di widget, redeploy, lalu buka URL branch itu.
- Di `uji.xynhub.com` dan `xynhub.com`, form hanya lolos bila host yang dibuka sama persis dengan `SITE_URL`. Di `<proyek>.vercel.app` produksi form tidak bisa dipakai.

### Turnstile

**[User]** Dashboard Cloudflare, halaman **Turnstile > Add widget**: mode Managed, hostname `xynhub.com` ([sumber](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/)). Subdomain ikut tercakup, termasuk `uji`. Paket gratis maksimal 10 hostname per widget ([sumber](https://developers.cloudflare.com/turnstile/additional-configuration/hostname-management/)). Untuk host preview buat widget uji terpisah, supaya secret produksi tidak dipakai di preview. Jangan mendaftarkan `vercel.app` utuh.

### Upstash

**[User]** <https://console.upstash.com>, tab **Redis > Create Database** ([sumber](https://upstash.com/docs/redis/overall/getstarted)). Pilih region terdekat dengan region Vercel Function (periksa di dashboard Vercel). URL dan token ada di halaman database, bagian **REST** ([sumber](https://upstash.com/docs/redis/features/restapi)). Paket dan kuota: periksa di dashboard.

### Deployment Protection

**[User]** **Settings > Deployment Protection**: **Vercel Authentication** dengan **Standard Protection**, yang melindungi semua URL kecuali domain produksi ([sumber](https://vercel.com/docs/deployment-protection)).

Untuk `smoke.yml`, buat secret [**Protection Bypass for Automation**](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation) di halaman yang sama. Secret itu membuka **semua** deployment proyek dan juga melewati Bot Protection serta mitigasi Firewall.

- Buat dua secret. Satu khusus GitHub, dan yang lain dipilih sebagai env var deployment. Vercel memasang secret terpilih itu ke setiap deployment, jadi yang dipakai GitHub tidak ikut terbaca oleh kode preview dan bisa dicabut sendiri.
- Baca kode pull request dari fork sebelum mengizinkan deployment-nya, karena kode itu bisa membaca env preview.

### Deployment Checks

**[User]** **Settings > Build and Deployment > Deployment Checks > Add Checks**, provider **GitHub**, pilih `ci-ok` ([sumber](https://vercel.com/docs/deployment-checks#github-checks)).

- Syaratnya **Auto-assign Custom Production Domains** aktif: **Settings > Environments > Production > Branch Tracking**.
- Jangan menambahkan job `smoke.yml` sebagai check. Ia berjalan sesudah deployment jadi.
- **Force Promote** melewati semua check. Jangan dipakai.
- Mengganti nama job `ci-ok` berarti check ini harus dipilih ulang.

### repository_dispatch

Tidak ada yang perlu dinyalakan. Integrasi Git Vercel mengirim `vercel.deployment.success` sendiri, dan workflow baru terpicu setelah filenya ada di `main` ([sumber](https://vercel.com/docs/git/vercel-for-github#repository-dispatch-events)). URL yang diterima adalah URL deployment, yang terlindungi, jadi smoke produksi pun butuh bypass. Untuk produksi, `success` berarti build selesai dan sudah dipromosikan ([sumber](https://github.com/vercel/repository-dispatch/tree/main/packages/repository-dispatch)). Jadi smoke berjalan setelah domain berpindah, dan deployment dengan `ci-ok` merah seharusnya tidak memicunya. Promosi manual mungkin tidak memicu smoke. Amati pada uji pertama. Aturan keamanannya ada di `docs/CICD.md`.

**[User]** Isi di GitHub, **Settings > Secrets and variables > Actions**. Tanpa ketiganya smoke gagal dan menyebut nama yang kurang. `scheduled.yml` tidak butuh apa pun.

| Jenis | Nama | Isi |
| --- | --- | --- |
| Variable | `VERCEL_PROJECT` | Nama proyek seperti yang muncul di URL |
| Variable | `VERCEL_SCOPE` | Slug akun atau team, bukan nama tampilannya |
| Secret | `VERCEL_AUTOMATION_BYPASS_SECRET` | Protection Bypass for Automation di atas |

- Cocokkan kedua Variable dengan URL deployment pertama: `https://<proyek>-<9 karakter>-<scope>.vercel.app`. Pakai nama proyek pendek yang tidak mirip domain, karena Vercel memotong URL yang panjang dan URL itu akan ditolak. Custom Domain Suffix tidak didukung.
- `SITE_URL` di Preview wajib `https`, karena smoke memeriksa `upgrade-insecure-requests`, yang hanya dipasang untuk https.
- Hasil smoke hanya muncul di tab Actions dan tidak menahan pull request.
- GitHub mematikan workflow terjadwal di repo publik setelah 60 hari tanpa aktivitas. Nyalakan lagi `scheduled.yml` di tab Actions.

### Firewall

**[User]** Sidebar **Firewall**. Perubahan baru berlaku setelah **Review Changes > Publish**, tanpa redeploy.

1. Rule rate limit: method `POST` dan path diawali `/api/`, per IP, fixed window 60 detik, 30 request (angka awal, lebih longgar dari batas aplikasi). Action **Log** dulu ([sumber](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting)).
2. **Rules > Bot Management > Bot Protection**: **Log** ([sumber](https://vercel.com/docs/vercel-firewall/vercel-waf/managed-rulesets#configure-bot-protection-managed-ruleset)).
3. Setelah beberapa hari trafik nyata bersih, ubah rule rate limit ke **429**. Bot Protection ke **Challenge** hanya bila pemantau uptime dan pengunjung tidak ikut terkena di log.

Hobby hanya memberi satu rule rate limit dan tiga custom rule. BotID butuh perubahan kode dan tidak dipakai.

### Pemantau uptime

**[User]** Di layanan pilihan sendiri, pantau `https://xynhub.com/api/health` dan `https://xynhub.com/id`, harapkan `200`, dengan notifikasi. Periksa apakah paket gratisnya mengizinkan pemakaian komersial. `/api/health` tidak memeriksa backend.

## Uji wajib sebelum domain asli

Keduanya dilakukan di `uji.xynhub.com`. Sebelumnya pastikan jalur normal bekerja: satu merge ke `main` menjadi **Current** setelah `ci-ok` hijau.

### `ci-ok` merah tidak mendapat domain produksi

Ruleset `main` hanya menerima pull request dengan `ci-ok` hijau, jadi jangan diuji lewat `main` dan jangan melonggarkan ruleset. Pakai branch buangan sebagai branch produksi sementara:

1. **[Agent]** Branch `drill/red-ci` berisi satu unit test yang sengaja gagal (build tetap berhasil). Push dan buka **draft** pull request, agar `ci.yml` berjalan.
2. **[User]** Catat deployment yang **Current**. Ubah **Settings > Environments > Production > Branch Tracking** ke `drill/red-ci` ([sumber](https://vercel.com/docs/git#production-branch)).
3. **[Agent]** Push commit kosong (`git commit --allow-empty`).
4. **[User]** Harapan: build **Ready**, `ci-ok` merah, deployment tidak menjadi **Current**, dan `uji.xynhub.com` tetap menayangkan versi sebelumnya.
5. **[User + Agent]** Kembalikan Branch Tracking ke `main`, tutup pull request, hapus branch.

Bila domain ikut berpindah, berhenti. Jangan lanjut ke domain asli.

### Latihan rollback

1. **[User]** Pastikan ada dua deployment produksi yang pernah **Current** (redeploy sekali bila perlu).
2. **Instant Rollback** pada kartu Production Deployment, pilih yang sebelumnya, **Confirm Rollback** ([sumber](https://vercel.com/docs/instant-rollback)). Periksa situsnya.
3. Sesudah rollback, auto-assign domain **mati** dan push baru tidak tayang. Batalkan lewat **Manage** pada kartu yang sama, pilih deployment terbaru, **Confirm**.

## Pemindahan domain

**[Izin]** Seluruh bagian ini.

1. Catat nama dan team proyek lama, isi **Settings > Domains**-nya, dan ekspor record DNS dari Cloudflare.
2. Ubah `SITE_URL` produksi ke `https://xynhub.com`, redeploy, tunggu **Current**. Header, canonical, dan status indeks ditentukan saat build.
3. Di proyek **baru**, **Settings > Domains > Add Existing** `xynhub.com`, lalu `www.xynhub.com` sebagai redirect ke apex ([sumber](https://vercel.com/docs/domains/working-with-domains/deploying-and-redirecting)).
   - Proyek lama di team yang sama: konfirmasi **Move Domain**. Jangan hapus dulu dari proyek lama ([sumber](https://vercel.com/docs/domains/working-with-domains/transfer-your-domain)).
   - Di akun atau team lain: tambahkan TXT `_vercel` yang ditampilkan **di samping** yang sudah ada.
4. Samakan record DNS dengan yang ditampilkan Vercel, semuanya **DNS only**, termasuk `www` (D-11).
5. Periksa: `/id` menayangkan situs baru, `www` mengalihkan ke apex, `curl -I` menunjukkan CSP dan HSTS, console bersih, dan kirim form menjawab `503` (bukan `403`) selama backend belum ada. Uji JSON-LD di Rich Results Test.
6. Hapus domain `uji.xynhub.com` beserta record-nya.

## Rollback

| Masalah | Tindakan |
| --- | --- |
| Rilis baru rusak | Instant Rollback seperti di atas, perbaiki lewat pull request, lalu batalkan rollback |
| Kembali ke situs lama | **[Izin]** Di proyek lama, **Settings > Domains > Add Existing** `xynhub.com` dan konfirmasi **Move Domain** (atau TXT `_vercel` baru bila beda team, nilainya berubah), lalu pulihkan record DNS dari ekspor |

Instant Rollback memakai build lama **beserta env lamanya**. Setelah rotasi secret, deployment sebelum rotasi memakai secret yang sudah mati.

## Rotasi secret

Di Vercel: ganti nilai, redeploy, uji, baru cabut yang lama bila layanannya mengizinkan.

| Secret | Cara | Catatan |
| --- | --- | --- |
| `TURNSTILE_SECRET_KEY` | Turnstile, widget, **Settings**, rotate secret key ([sumber](https://developers.cloudflare.com/turnstile/troubleshooting/rotate-secret-key/)) | Secret lama berlaku sekitar 2 jam. Secret ini juga **kunci HMAC hash IP**, jadi rotasi mereset hitungan rate limit |
| `UPSTASH_REDIS_REST_TOKEN` | Rutin: buat database baru, ganti URL dan token, redeploy, hapus yang lama | Reset password mencabut token seketika dan me-restart database ([sumber](https://upstash.com/docs/redis/features/restapi)). Pakai bila token bocor. Sampai redeploy, limiter jatuh ke memori |
| Bypass automation | Buat secret kedua, ganti di GitHub, hapus yang lama, redeploy | [Sumber](https://vercel.com/docs/deployment-protection/methods-to-bypass-deployment-protection/protection-bypass-automation) |
| `API_TOKEN` | Terbitkan di backend, ganti, redeploy | Di server sendiri juga secret BuildKit saat build |
| `TUNNEL_TOKEN` | **Networking > Tunnels**, tunnel, **Rotate token**, ubah `deploy/tunnel.env`, buat ulang container ([sumber](https://developers.cloudflare.com/tunnel/advanced/tunnel-tokens/)) | Bila bocor, pilih **Also disconnect existing replicas**. Situs mati sampai token baru terpasang |

## Jalur server sendiri

Dipakai hanya bila dipilih. `release-image.yml` dan `deploy/deploy.sh` (deploy bergilir dan rollback) **menunggu P6-5** dan belum ada.

### Image dan env

Satu image per environment, karena halaman statis, header, dan `NEXT_PUBLIC_*` dibuat saat build.

```bash
docker build -t xynhub-web:<sha> \
  --build-arg APP_ENV=production \
  --build-arg SITE_URL=https://xynhub.com \
  --build-arg NEXT_PUBLIC_TURNSTILE_SITE_KEY=<site key> \
  .
```

Bila backend sudah ada, tambahkan `--build-arg API_BASE_URL=...` dan `--secret id=api_token,env=API_TOKEN`. `NEXT_PUBLIC_GA_ID` opsional.

Di server, salin `deploy/web.env.example` menjadi `deploy/web.env` dan `deploy/tunnel.env.example` menjadi `deploy/tunnel.env`, lalu isi. `CLIENT_IP_SOURCE=cloudflare` sudah diset oleh compose.

```bash
WEB_IMAGE=xynhub-web:<sha> docker compose -f deploy/compose.yaml up -d --wait
```

Jangan menyertakan `deploy/compose.local.yaml`, dan jangan mempublikasikan port. `CF-Connecting-IP` hanya bisa dipercaya bila container tidak terjangkau selain lewat Tunnel.

### Tunnel dan DNS

1. **[User]** **Networking > Tunnels > Create Tunnel**, salin token ke `tunnel.env` ([sumber](https://developers.cloudflare.com/tunnel/setup/)).
2. **[Izin]** Pada tunnel itu, **Routes > Add route > Published application**: hostname `xynhub.com`, service `http://caddy:8080`. Jangan mengubah header `Host`, karena pemeriksaan `Origin` memakainya. Record apex lama harus diganti (ekspor dulu untuk kembali).
3. Pengalihan `www` ke apex diatur di Cloudflare (periksa di dashboard).

### WAF dan rate limit

- **Security rules > Create rule > Rate limiting rules** untuk path diawali `/api/` ([sumber](https://developers.cloudflare.com/waf/rate-limiting-rules/create-zone-dashboard/)). Paket Free: satu rule, periode dan blokir 10 detik ([sumber](https://developers.cloudflare.com/waf/rate-limiting-rules/)). Bila action Log tidak tersedia, mulai dengan batas longgar lalu periksa Security events.
- Matikan **Email Address Obfuscation** (aktif secara default, [sumber](https://developers.cloudflare.com/waf/tools/scrape-shield/email-address-obfuscation/)). Matikan juga fitur lain yang menyisipkan atau menulis ulang script, lalu periksa console (periksa di dashboard).
- Limiter memori berlaku per replika. Upstash opsional di jalur ini (D-27).
