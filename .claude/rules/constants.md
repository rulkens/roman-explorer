---
paths:
  - "packages/*/src/**/*.{ts,tsx}"
  - "tools/**/*.ts"
---

**Module-level constants live in `<thing>.constants.ts` beside the module**, never in the module that uses them: SCREAMING_SNAKE names, literals, arrays, objects, `as const` values, and a slice's initial state (`<SLICE>_INITIAL_STATE`). Runtime instances (`createSlice` results, `new Map()` caches, contexts, functions) stay. `tests/conventions/constantsInConstantsFiles.test.ts` enforces it.
