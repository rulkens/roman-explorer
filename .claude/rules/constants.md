---
paths:
  - "packages/**/*.ts"
  - "packages/**/*.tsx"
  - "packages/**/*.py"
---

**Constants live in `<thing>.constants.ts` / `<thing>.constants.py`** (owner rule, 2026-12-12): module-level constants (URLs, sizes, thresholds, caps, colour ramps, magic strings like `'3, 4'`) go to a constants file named for the module, component or folder they belong to, beside it: `buildIndex.constants.ts`, `AreaPanel/AreaPanel.constants.ts`, `mosaic/mosaic.constants.ts`, `scripts/mast_inventory.constants.py`. Group them per thing; don't make one file per constant, and don't keep a repo-wide dump. Symbols are SCREAMING_SNAKE. No magic values in code: a single-use value keeps its name, in the constants file. Not constants: types (`@types/`), and values local to one function body.
