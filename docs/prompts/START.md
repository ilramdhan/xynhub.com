# Prompt untuk terminal baru

Untuk user. Agent tidak perlu membaca file ini.

Satu wave satu terminal baru, berurutan. Hanya R5 dan R6 yang boleh bersamaan. Buka terminal, jalankan perintah ini, lalu tempel prompt wave-nya:

```bash
cd /Users/ilhamramadhan/WebstormProjects/xynhub-landingpage && claude
```

Bila sesi terputus di tengah wave, buka terminal baru dan tempel prompt yang sama dengan tambahan: `Lanjutkan dari docs/STATE.md, jangan mengulang task yang sudah selesai.`

## R1. Persiapan dan skill

Syarat: tidak ada.

```text
Kerjakan wave R1 sesuai docs/prompts/r1.md dan docs/prompts/README.md.
Kerjakan dengan sub-agent driven supaya hemat konteks dan cepat. Anda orchestrator, jangan mengerjakan sendiri kecuali task bertanda langsung.
Kerjakan R1-1, R1-2, lalu R1-3 berurutan.
Pakai skill sesuai tabel di r1.md, maksimal tiga per sub-agent. Ini redesign total, jadi tampilan lama bukan acuan.
Berhenti di akhir wave, perbarui docs/STATE.md, lalu laporkan hasilnya.
```

## R2. Arah visual

Syarat: R1 selesai.

```text
Kerjakan wave R2 sesuai docs/prompts/r2.md dan docs/prompts/README.md.
Kerjakan dengan sub-agent driven supaya hemat konteks dan cepat. Anda orchestrator, jangan mengerjakan sendiri kecuali task bertanda langsung.
Kirim 3 peneliti paralel, lalu 3 pembuat prototipe paralel. Berhenti dan tunggu saya memilih arah.
Pakai skill sesuai tabel di r2.md, maksimal tiga per sub-agent. Ini redesign total, jadi tampilan lama bukan acuan.
Berhenti di akhir wave, perbarui docs/STATE.md, lalu laporkan hasilnya.
```

## R3. Design system, header, footer

Syarat: arah sudah dipilih di R2.

```text
Kerjakan wave R3 sesuai docs/prompts/r3.md dan docs/prompts/README.md.
Kerjakan dengan sub-agent driven supaya hemat konteks dan cepat. Anda orchestrator, jangan mengerjakan sendiri kecuali task bertanda langsung.
Kerjakan R3-1 dulu, lalu kirim R3-2, R3-3, dan R3-4 paralel.
Pakai skill sesuai tabel di r3.md, maksimal tiga per sub-agent. Ini redesign total, jadi tampilan lama bukan acuan.
Berhenti di akhir wave, perbarui docs/STATE.md, lalu laporkan hasilnya.
```

## R4. Beranda dan form

Syarat: R3 selesai.

```text
Kerjakan wave R4 sesuai docs/prompts/r4.md dan docs/prompts/README.md.
Kerjakan dengan sub-agent driven supaya hemat konteks dan cepat. Anda orchestrator, jangan mengerjakan sendiri kecuali task bertanda langsung.
Kirim R4-1 dan R4-2 paralel. Berhenti dan tunggu saya menyetujui beranda.
Pakai skill sesuai tabel di r4.md, maksimal tiga per sub-agent. Ini redesign total, jadi tampilan lama bukan acuan.
Berhenti di akhir wave, perbarui docs/STATE.md, lalu laporkan hasilnya.
```

## R5. Layanan, portofolio, bacaan

Syarat: beranda disetujui di R4.

```text
Kerjakan wave R5 sesuai docs/prompts/r5.md dan docs/prompts/README.md.
Kerjakan dengan sub-agent driven supaya hemat konteks dan cepat. Anda orchestrator, jangan mengerjakan sendiri kecuali task bertanda langsung.
Kirim R5-1, R5-2, dan R5-3 paralel.
Pakai skill sesuai tabel di r5.md, maksimal tiga per sub-agent. Ini redesign total, jadi tampilan lama bukan acuan.
Berhenti di akhir wave, perbarui docs/STATE.md, lalu laporkan hasilnya.
```

## R6. Tentang, ekosistem, halaman sistem

Syarat: beranda disetujui di R4.

```text
Kerjakan wave R6 sesuai docs/prompts/r6.md dan docs/prompts/README.md.
Kerjakan dengan sub-agent driven supaya hemat konteks dan cepat. Anda orchestrator, jangan mengerjakan sendiri kecuali task bertanda langsung.
Kirim R6-1 dan R6-2 paralel.
Pakai skill sesuai tabel di r6.md, maksimal tiga per sub-agent. Ini redesign total, jadi tampilan lama bukan acuan.
Berhenti di akhir wave, perbarui docs/STATE.md, lalu laporkan hasilnya.
```

**Bila R5 masih berjalan di terminal lain,** jangan memakai folder yang sama. Buka terminal kedua dengan perintah ini:

```bash
cd /Users/ilhamramadhan/WebstormProjects/xynhub-landingpage && git worktree add ../xynhub-redesign-r6 -b redesign-r6 redesign && cd ../xynhub-redesign-r6 && cp .env.example .env.local && pnpm install --frozen-lockfile && claude
```

Lalu tempel:

```text
Kerjakan wave R6 sesuai docs/prompts/r6.md dan docs/prompts/README.md.
Kerjakan dengan sub-agent driven supaya hemat konteks dan cepat. Anda orchestrator, jangan mengerjakan sendiri kecuali task bertanda langsung.
Kirim R6-1 dan R6-2 paralel.
R5 sedang berjalan di checkout utama. Bekerja hanya di worktree ini, branch redesign-r6, port 3111 dan 3112. Jangan mengubah checkout utama dan jangan merge ke redesign sebelum saya bilang R5 selesai.
Pakai skill sesuai tabel di r6.md, maksimal tiga per sub-agent. Ini redesign total, jadi tampilan lama bukan acuan.
Berhenti di akhir wave, perbarui docs/STATE.md, lalu laporkan hasilnya.
```

Setelah R5 selesai, ketik di terminal R6: `R5 sudah selesai. Merge redesign-r6 ke redesign, selesaikan konflik, lalu jalankan seluruh e2e.`

## R7. Gerak dan pembersihan

Syarat: R5 dan R6 sudah masuk `redesign`.

```text
Kerjakan wave R7 sesuai docs/prompts/r7.md dan docs/prompts/README.md.
Kerjakan dengan sub-agent driven supaya hemat konteks dan cepat. Anda orchestrator, jangan mengerjakan sendiri kecuali task bertanda langsung.
Kerjakan R7-1, lalu R7-2.
Pakai skill sesuai tabel di r7.md, maksimal tiga per sub-agent. Ini redesign total, jadi tampilan lama bukan acuan.
Berhenti di akhir wave, perbarui docs/STATE.md, lalu laporkan hasilnya.
```

## R8. QA dan gabung ke main

Syarat: R7 selesai.

```text
Kerjakan wave R8 sesuai docs/prompts/r8.md dan docs/prompts/README.md.
Kerjakan dengan sub-agent driven supaya hemat konteks dan cepat. Anda orchestrator, jangan mengerjakan sendiri kecuali task bertanda langsung.
Kirim 3 auditor paralel, lalu perbaiki temuan yang terbukti. Jangan push atau merge sebelum saya mengizinkan.
Pakai skill sesuai tabel di r8.md, maksimal tiga per sub-agent. Ini redesign total, jadi tampilan lama bukan acuan.
Berhenti di akhir wave, perbarui docs/STATE.md, lalu laporkan hasilnya.
```
