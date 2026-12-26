@AGENTS.md

## Khusus Claude Code

- Mulai sesi dengan `/next-task`. Skill itu menjalankan alur di `docs/WORKFLOW.md`.
- Aturan per area ada di `.claude/rules/` dan termuat otomatis saat file yang cocok dibaca.
- Sub-agent tidak mewarisi percakapan. Selalu pakai template brief di `docs/WORKFLOW.md`.
