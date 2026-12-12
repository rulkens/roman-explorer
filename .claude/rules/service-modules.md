---
paths:
  - "packages/explorer/src/services/**"
---

**Every service has its own folder in `services/`, and that folder is a module** (owner rule, 2026-12-12), even a one-file service (`services/previewCache/previewCache.ts`). It reads as one thing from outside. Its top level holds one entry file (`skyAdapter/createSkyAdapter.ts`) and that file's constants; every other part sits in a subfolder by role: `layers/`, `events/`, `aladin/` (wrappers and patches of the library it drives), and `utils/` for its own pure helpers. Code outside the module imports the entry only; tests may import a part to test it. A pure helper that only this module uses lives in its `utils/`, not in `src/utils/`; once a second module or a saga needs it, it moves up. `utils/` stays pure at every depth (`utilsPurity.test.ts`), so a helper that touches the library goes in the role folder instead. `tests/conventions/serviceModules.test.ts` enforces the entry rule.
