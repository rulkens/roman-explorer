---
paths:
  - "packages/**/*.ts"
  - "packages/**/*.tsx"
  - "packages/**/*.py"
  - "tools/**/*.ts"
---

**Constants live in `<thing>.constants.ts` / `<thing>.constants.py`** (owner rule, 2026-12-12): module-level constants (URLs, sizes, thresholds, caps, colour ramps, magic strings like `'3, 4'`) go to a constants file named for the module, component or folder they belong to, beside it: `buildIndex.constants.ts`, `AreaPanel/AreaPanel.constants.ts`, `mosaic/mosaic.constants.ts`, `scripts/mast_inventory.constants.py`. Group them per thing; don't make one file per constant, and don't keep a repo-wide dump. Symbols are SCREAMING_SNAKE. No magic values in code: a single-use value keeps its name, in the constants file. A slice's initial state is a constant too (`<SLICE>_INITIAL_STATE`). Not constants: types (`@types/`), values local to one function body, and runtime instances (`createSlice` results, `new Map()` caches, contexts, functions). `tests/conventions/constantsInConstantsFiles.test.ts` enforces it for TypeScript.
