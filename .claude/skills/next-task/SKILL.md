---
name: next-task
description: Lanjutkan pembangunan xynhub.com dari task berikutnya di docs/STATE.md memakai alur sub-agent. Pakai saat user bilang "lanjut", "next task", "kerjakan wave N", atau memulai sesi eksekusi baru.
---

1. Baca `docs/STATE.md`, lalu `docs/WORKFLOW.md`, lalu tabel wave dan task wave aktif di `docs/PLAN.md`.
2. Bila user menyebut wave atau task tertentu, pakai itu. Jika tidak, ambil wave pertama yang belum selesai. Bila wave sebelumnya belum masuk `main` (untuk wave R: branch `redesign`), beri tahu user dan berhenti. Pengecualian: R5 serta R6 tidak saling menunggu.
3. Untuk wave R (redesign), ikuti `docs/prompts/r<nomor>.md` dan `docs/prompts/README.md`. Basisnya branch `redesign`, bukan `main`. Tampilan lama bukan acuan: kebutuhan halaman dibaca dari `docs/redesign/INVENTORY.md`.
4. Untuk P6 dan P7, task-nya ada di `docs/RELEASE.md`. Jalankan alur di `docs/WORKFLOW.md` persis urutannya.
5. Berhenti di akhir wave, perbarui `docs/STATE.md`, lalu laporkan hasil ke user.
