---
paths:
  - "packages/**/src/sagas/**"
  - "packages/**/src/resources/**"
  - "packages/**/src/components/**"
  - "packages/**/src/utils/**"
  - "packages/api/src/**"
---

**Logic that can be pure goes in `utils/<area>/<fn>.ts`**: one exported function, input to output, no I/O, no module state, no clock or randomness. Sagas, adapters, workers and containers only orchestrate (read, call helpers, perform effects, dispatch); a branch or a calculation inside one is an extraction candidate, with a test beside it.

**One concern per file**: split on a second concern, not on size. A module that watches the view, hit-tests and draws is three modules.

Enforced by `tests/conventions/utilsPurity.test.ts` (no I/O, state or UI imports, no globals, no module `let` in `utils/`), `fileSize.test.ts` (250 lines) and `folderSize.test.ts` (12 entries); their ledgers of exceptions are expected empty and only shrink.
