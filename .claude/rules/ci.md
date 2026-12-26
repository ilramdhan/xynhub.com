---
paths:
  - ".github/**"
  - "Dockerfile"
  - "deploy/**"
  - "pnpm-workspace.yaml"
---

# CI/CD

Baca `docs/CICD.md`, terutama aturan keamanan workflow.

- Action dikunci ke SHA yang dicari dari tag resminya, bukan dari ingatan.
- Tidak ada `${{ }}` berisi data event di dalam `run:`.
- Tidak ada secret pada workflow `pull_request`.
- Job baru di `ci.yml` harus masuk `needs` milik `ci-ok`.
- Jangan melonggarkan check agar lulus. Perbaiki penyebabnya.
- Push, merge, deploy, dan perubahan dashboard hanya dengan izin user.
