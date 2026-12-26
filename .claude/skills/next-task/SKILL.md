---
name: next-task
description: Lanjutkan pembangunan xynhub.com dari task berikutnya di docs/STATE.md memakai alur sub-agent. Pakai saat user bilang "lanjut", "next task", "kerjakan wave N", atau memulai sesi eksekusi baru.
---

1. Baca `docs/STATE.md`, lalu `docs/WORKFLOW.md`, lalu tabel wave dan task wave aktif di `docs/PLAN.md`.
2. Bila user menyebut wave atau task tertentu, pakai itu. Jika tidak, ambil wave pertama yang belum selesai. Bila wave sebelumnya belum masuk `main`, beri tahu user dan berhenti.
3. Jalankan alur di `docs/WORKFLOW.md` persis urutannya.
4. Berhenti di akhir wave, perbarui `docs/STATE.md`, lalu laporkan hasil ke user.
