---
paths:
  - "src/server/**"
  - "src/app/api/**"
  - "src/config/env.ts"
  - "src/proxy.ts"
  - "next.config.ts"
---

# Server dan data

Baca `docs/API.md` dan `docs/SECURITY.md`.

- `openapi.yaml` diubah lebih dulu, baru kode. `src/server/api/generated/` tidak diedit tangan.
- Setiap file di `src/server/` diawali `import "server-only"`, kecuali kode generated.
- Aturan per lingkungan memakai `APP_ENV`, bukan `NODE_ENV` atau `VERCEL_ENV`.
- Panggilan backend hanya lewat `apiFetch`. Respons divalidasi Zod sebelum dipakai.
- Urutan guard pada `POST` mengikuti `docs/SECURITY.md`. Jangan diubah tanpa keputusan tertulis.
- Error ke client berbentuk `application/problem+json` tanpa stack trace atau pesan backend.
- Jangan mencatat body, email, telepon, IP mentah, atau token.
- `proxy.ts` hanya mengurus locale. Proteksi berada di route handler.
- Setiap guard punya test untuk jalur gagal, bukan hanya jalur sukses.
