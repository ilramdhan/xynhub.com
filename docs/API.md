# API

`docs/api/openapi.yaml` adalah kontrak. Dokumen ini menjelaskan perilaku yang tidak terlihat dari skema. Tipe dan validator dihasilkan dari file itu lewat `pnpm api:gen`, tidak ditulis tangan.

## Dua lapis

```text
Browser ── POST /api/leads, /api/waitlist ──> Next.js server ── Bearer token ──> Backend /v1/*
           (publik, dijaga)                   (validasi, proteksi)              (mock dulu, nanti asli)
```

- **Backend `/v1/*`** didefinisikan di `openapi.yaml`. Hanya server Next yang memanggilnya.
- **`/api/*` milik Next** adalah pintu publik. Isinya hanya dua form dan `/api/health`.
- Konten dibaca langsung oleh Server Component. Tidak ada endpoint publik untuk konten.

## Mock dan backend asli

Semua panggilan lewat satu fungsi `apiFetch` di `src/server/api/client.ts`.

| `API_BASE_URL` | Perilaku |
| --- | --- |
| Kosong | `Request` diteruskan ke `handleMock(request)`, yang mengembalikan `Response` dari fixture |
| Terisi | Permintaan yang sama dikirim lewat `fetch` dengan timeout, retry, dan circuit breaker |

Kedua jalur memakai URL, header, body, dan validasi Zod yang sama. Jalur jaringan memanggil `fetch(url, init)`, bukan `fetch(request)`, karena Next men-dedupe `GET` saat render dan retry akan menerima kegagalan pertama lagi. Mengganti mock dengan backend asli cukup lewat env, tanpa mengubah halaman.

Mode asli tidak pernah diam-diam kembali ke mock. Jika backend gagal saat revalidasi, Next tetap menyajikan halaman terakhir yang berhasil. Jika gagal saat build, build ikut gagal.

**Penyimpanan lead.** Mock tidak menyimpan apa pun. Agar lead asli tidak hilang diam-diam, `POST` pada mode mock mengembalikan `503 unavailable` kecuali `ALLOW_MOCK_WRITES=true`. Nilai itu ditolak saat `APP_ENV=production`, di Vercel maupun Docker. Di produksi tanpa backend, form menampilkan WhatsApp dan email.

## Aturan request

- `locale` berupa query parameter wajib agar URL bisa di-cache per bahasa. Response sudah satu bahasa.
- Data yang belum diterjemahkan tidak dikembalikan. Detail yang tidak ada menghasilkan `404`.
- `Authorization: Bearer <API_TOKEN>` pada setiap request.
- `X-Request-Id` dikirim oleh Next dan dikembalikan backend pada header serta `requestId`.
- `Idempotency-Key` wajib untuk `POST`. Key dan body yang sama dalam 24 jam mengembalikan hasil pertama. Key sama dengan body berbeda menghasilkan `409 idempotency_conflict`. Perbandingan body mengabaikan `consentedAt`, karena Next membuatnya ulang pada setiap percobaan. Yang disimpan adalah nilai dari percobaan pertama. Key berlaku per endpoint, tidak membedakan huruf besar dan kecil, dan tidak terpakai oleh request yang ditolak `422`. Replay yang datang bersamaan hanya menyimpan satu data.
- Waitlist ganda dengan key baru dijawab `201` dengan `id` dan `createdAt` baru, agar tidak membocorkan siapa yang sudah terdaftar.
- Teks boleh memuat karakter NUL. Backend membuangnya, bukan menjawab `500`.
- `GET` sebaiknya mengirim `ETag` dan `Cache-Control`.

## Aturan response

Sukses: `{ "data": ... }`, ditambah `meta.nextCursor` pada daftar berhalaman. Gagal: `application/problem+json` sesuai RFC 9457.

```json
{
  "type": "/problems/validation_failed",
  "title": "Request is invalid",
  "status": 422,
  "code": "validation_failed",
  "requestId": "0f2c5b0e-6c3b-4a55-9b0f-7f3f3f0a9d11",
  "errors": [{ "field": "email", "code": "invalid_format" }]
}
```

| Status | `code` | Dipakai saat |
| --- | --- | --- |
| 401 | `unauthorized` | Token salah |
| 404 | `not_found` | Slug tidak ada |
| 409 | `idempotency_conflict` | Key dipakai ulang dengan body lain |
| 413 | `payload_too_large` | Body melewati batas |
| 422 | `validation_failed` | Body atau query tidak valid |
| 429 | `rate_limited` | Sertakan `Retry-After` dalam detik. Next meneruskan 1 sampai 86400, nilai lain menjadi 60 |
| 500 | `internal_error` | Kesalahan tak terduga, tanpa detail internal |
| 503 | `unavailable` | Dependensi mati atau circuit terbuka |

`code` harus cocok dengan status di tabel. Next mengabaikan problem yang tidak cocok, dan `404` tanpa problem yang sah dianggap error, bukan konten yang hilang, agar halaman terakhir tetap tampil. Respons lebih dari 5 MB ditolak. Untuk `GET` yang di-cache, Next sudah membaca seluruh isinya sebelum batas itu diperiksa. UI menerjemahkan `code`. `title` dan `detail` tidak pernah ditampilkan ke pengunjung.

## Endpoint publik Next

### `POST /api/leads`

Body sama dengan `LeadInput`, dengan perbedaan:

| Field | Aturan |
| --- | --- |
| `consent` | Wajib `true`. Server mengubahnya menjadi `consentedAt` |
| `turnstileToken` | Wajib, maks 2048 karakter |
| `website` | Honeypot. Bila terisi, balas `201` palsu dan jangan diteruskan |

Header `Idempotency-Key` dibuat browser sekali per isian form dan dipertahankan saat user mencoba lagi. Response `201` berisi `Receipt`. Tambahan error: `403` dengan code `bot_check_failed` atau `origin_not_allowed`, dan `415` dengan code `unsupported_media_type`. Tiga code ini hanya ada di lapis Next. Semua respons membawa `X-Request-Id`, ID yang sama dengan di log dan backend.

Pada `422`, `errors[].field` bisa berisi nama yang bukan field terlihat: `turnstileToken`, `Idempotency-Key`, atau `""` untuk field tak dikenal, karena nama kiriman pengunjung tidak digemakan.

### `POST /api/waitlist`

Body sama dengan `WaitlistInput`, dengan perbedaan yang sama.

### `GET /api/health`

`200 {"status":"ok"}` bila proses hidup. Tidak memeriksa backend, karena backend yang mati tidak boleh membuat container website ikut di-restart.

## Suite kontrak dan backend

`src/server/api/contract.test.ts` berjalan terhadap mock di `pnpm check`, atau terhadap backend lewat `CONTRACT_BASE_URL` dan `CONTRACT_API_TOKEN`. Jangan arahkan ke produksi, karena suite menyimpan lead uji. Panduan membangun backend ada di `docs/BACKEND_HANDOFF.md`. Perubahan aturan di dokumen ini ikut ditulis di sana.

## Mengubah kontrak

1. Ubah `openapi.yaml`, lalu `pnpm api:lint` dan `pnpm api:gen`.
2. Perbarui fixture. Test kontrak memvalidasi semua fixture terhadap skema.
3. Penambahan field opsional menaikkan versi minor. Menghapus atau mengubah makna field butuh `/v2`.
4. Catat di `docs/DECISIONS.md`.
