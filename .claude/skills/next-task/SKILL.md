---
name: next-task
description: Lanjutkan pembangunan xynhub.com dari task berikutnya di docs/STATE.md memakai alur sub-agent. Pakai saat user bilang "lanjut", "next task", "kerjakan fase N", atau memulai sesi eksekusi baru.
---

1. Baca `docs/STATE.md`, lalu `docs/WORKFLOW.md`, lalu hanya bagian fase aktif di `docs/PLAN.md`.
2. Bila user menyebut fase atau task tertentu, pakai itu. Jika tidak, ambil task pertama yang belum selesai dan dependensinya sudah terpenuhi.
3. Jalankan alur di `docs/WORKFLOW.md` persis urutannya.
4. Berhenti di akhir fase, perbarui `docs/STATE.md`, lalu laporkan hasil ke user.
