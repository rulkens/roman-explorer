---
paths:
  - "packages/explorer/src/**/*.ts"
---

**Every named generator ends in `Saga`**, module-level or nested (`runMosaicSaga`, `flushSaga`, `guardedSaga`), and its file is named for its export. Anonymous generators passed inline to `fork`/`takeEvery` are exempt. `tests/conventions/sagaNames.test.ts` enforces it.
