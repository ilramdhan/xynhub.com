# Keamanan

Situs ini tidak punya login, pembayaran, atau unggahan. Yang perlu dilindungi: data calon klien, ketersediaan form, secret server, dan integritas halaman.

## Ancaman dan kontrol

| Ancaman | Kontrol | Task |
| --- | --- | --- |
| Spam dan bot pada form | Turnstile, honeypot, rate limit, proteksi edge | P4 |
| Banjir request | Halaman statis di CDN, firewall edge, batas body | P4, P6 |
| Request lintas situs | Cek `Origin` dan `Content-Type: application/json` | P4 |
| XSS | React escape, Markdown tanpa HTML mentah, CSP | P2, P6 |
| Clickjacking | `frame-ancestors 'none'` | P6 |
| Secret bocor | `server-only`, validasi env, secret scan | P0, P6 |
| Backend lambat atau mati | Timeout, retry terbatas, circuit breaker, ISR | P2 |
| Kebocoran data pribadi | Tidak ada PII di log, analitik, atau URL | P4 |
| Dependency berbahaya | Versi terkunci, script install dibatasi pnpm, audit di CI | P0 |

## Urutan pemeriksaan `POST /api/*`

Yang murah lebih dulu. Berhenti pada kegagalan pertama.

1. `Content-Type` harus `application/json`, jika tidak `415`.
2. Host pada `Origin` harus sama dengan host request, jika tidak `403`. `Origin` kosong ditolak. Host dibaca dari header `Host`, bukan `X-Forwarded-Host`, jadi proxy di depan Next wajib meneruskan `Host` asli.
3. Body maksimal 32 KB, dihitung saat stream dibaca. Jangan percaya `Content-Length`. Lewat batas `413`. Body yang belum lengkap dalam 10 detik dijawab `503`.
4. Rate limit: 5 request per 10 menit per IP, per endpoint. Lewat batas `429` dengan `Retry-After`. Sliding window Upstash adalah perkiraan, jadi lonjakan di pergantian window bisa meloloskan sampai 10. Diterima karena Turnstile tetap memeriksa tiap request.
5. Validasi Zod dan `Idempotency-Key`, gagal `422`.
6. Honeypot terisi: balas `201` palsu, jangan teruskan. Key yang sama mendapat receipt palsu yang sama. Bot yang mengukur waktu jawaban atau mengirim body lain dengan key yang sama masih bisa membedakannya. Diterima, karena Turnstile tetap menjaga jalur asli.
7. Turnstile diverifikasi di server. Cocokkan `success`, `hostname` dengan `SITE_URL`, dan `action` (`leads` atau `waitlist`, sama dengan widget). Gagal `403`. Secret uji Cloudflare selalu menjawab `hostname: example.com` tanpa `action`, ditandai `metadata.result_with_testing_key: true`. Untuk jawaban itu kedua pencocokan dilewati di luar produksi, dan request ditolak di produksi.
8. Teruskan ke backend lewat `apiFetch`.

### Saat layanan pendukung mati

| Layanan | Perilaku | Alasan |
| --- | --- | --- |
| Upstash error atau lambat | Pindah ke limiter memori, catat peringatan | Turnstile masih melindungi |
| Turnstile siteverify | Tolak dengan `503`, tampilkan WhatsApp dan email | Tanpa verifikasi, form terbuka untuk bot |
| Backend | `503`, isian tetap ada | Lead tidak boleh hilang tanpa pemberitahuan |

`@upstash/ratelimit` tidak melempar error saat lambat, tetapi mengembalikan `success: true` dengan `reason: "timeout"`. Setel `timeout` 1000 ms dan perlakukan alasan itu sebagai kegagalan.

Token Turnstile berlaku 5 menit dan sekali pakai. Setelah gagal kirim, widget harus di-reset. Retry siteverify memakai `idempotency_key` yang sama.

## IP pengunjung

`X-Forwarded-For` bisa dipalsukan. Sumber IP dipilih lewat `CLIENT_IP_SOURCE`:

- `vercel`: `x-vercel-forwarded-for`.
- `cloudflare`: `CF-Connecting-IP`. Aman hanya jika container tidak bisa dijangkau selain lewat Tunnel.
- `none`: satu bucket bersama. Hanya untuk lokal dan test, dan ditolak `env.ts` di produksi.

IPv6 dihitung per /64. Header yang hilang atau tidak valid masuk ke satu bucket bersama.

IP di-hash dengan HMAC sebelum menjadi key Redis, memakai `TURNSTILE_SECRET_KEY` sebagai kunci.

## Header

Dipasang di `next.config.ts` untuk semua route. Pengecualian: yang dijawab Next sebelum `headers()` tidak membawa header ini, yaitu redirect 308 untuk trailing slash dan garis miring ganda, serta 500 untuk URL dengan encoding rusak atau method `TRACE`. Isinya bukan halaman, jadi diterima.

```text
Content-Security-Policy:
  default-src 'self';
  script-src 'self' 'unsafe-inline' https://challenges.cloudflare.com;
  style-src 'self' 'unsafe-inline';
  img-src 'self' data: blob:;
  font-src 'self';
  connect-src 'self';
  frame-src https://challenges.cloudflare.com;
  worker-src 'self' blob:;
  object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
  upgrade-insecure-requests
Strict-Transport-Security: max-age=63072000
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
Cross-Origin-Opener-Policy: same-origin
```

`'unsafe-inline'` pada script adalah kompromi sadar. Next menyisipkan script inline, dan nonce mengharuskan setiap halaman dirender per request sehingga cache CDN hilang. Risikonya diterima karena tidak ada login dan tidak ada konten buatan pengunjung yang dirender. Pindah ke nonce jika salah satunya berubah.

`upgrade-insecure-requests` dan HSTS hanya dipasang bila `SITE_URL` memakai `https`, agar aset di `http://localhost` tidak dinaikkan ke HTTPS saat e2e. `headers()` dievaluasi saat build, jadi yang berlaku adalah `SITE_URL` saat build. Image harus dibuild dengan `SITE_URL` tempat ia dijalankan. Verifikasi keduanya di URL preview.

`unsafe-eval` hanya untuk `next dev`. Bila `NEXT_PUBLIC_GA_ID` terisi, `https://www.googletagmanager.com` ditambahkan ke `script-src`, `img-src`, dan `connect-src`, `https://*.google-analytics.com` ke `img-src` dan `connect-src`, dan `https://*.google.com` ke `connect-src`. Domain iklan tidak dipasang. `includeSubDomains` baru dipasang setelah semua subdomain dipastikan HTTPS. `preload` tidak dipasang.

## Data pribadi (UU PDP)

- Field dibatasi pada yang ada di `LeadInput`. Persetujuan berupa checkbox yang tidak dicentang dari awal, dengan link ke kebijakan privasi.
- Log berisi request ID, route, status, durasi, `code`, dan `reason` berupa teks tetap dari server. Tidak berisi nama, email, telepon, pesan, IP mentah, atau token.
- Analitik dimuat hanya setelah persetujuan, dan bisa ditarik kembali.

## Container dan server

- Image multi-stage, user non-root, filesystem read-only, `cap_drop: ALL`, `no-new-privileges`, batas memori dan CPU.
- Port aplikasi tidak dipublikasikan ke host. Hanya `cloudflared` yang membuka koneksi keluar.
- Base image dikunci dengan digest dan dipindai di CI.

## CI/CD

Aturan workflow, secret, dependency, dan gerbang rilis ada di `docs/CICD.md`.

## Checklist rilis

- [ ] Header terverifikasi di domain produksi dan tidak ada pelanggaran CSP di console
- [ ] Form ditolak tanpa token, dengan token palsu, token lama, origin lain, dan body besar
- [ ] Rate limit terbukti bekerja di environment yang dirilis
- [ ] Bundle client tidak memuat nama atau nilai secret
- [ ] `APP_ENV=production`, `ALLOW_MOCK_WRITES` tidak ada, dan `/id/dev/ui` menjawab 404 di produksi
- [ ] Rule firewall aktif dalam mode log dulu, lalu block
