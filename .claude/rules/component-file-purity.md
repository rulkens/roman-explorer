---
paths:
  - "packages/explorer/src/components/**/*.{ts,tsx}"
---

**Component and hook files hold only their component or hook**: a `<Name>.tsx` or `use<Name>.ts` declares itself and its `<Name>Props` and nothing else. Module-level constants go to `<Name>.constants.ts` beside it, helpers to `utils/<fn>.ts` (or a component file of their own when they render). Held in review; no test enforces it yet.
