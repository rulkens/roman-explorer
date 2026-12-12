---
paths:
  - "packages/*/src/**/*.{ts,tsx}"
---

**One symbol per file** in `utils/` and `@types/` (`packages/explorer/src/` and `packages/data/src/` alike): one function per `utils/` file, one type per `@types/` file, filename = the symbol's name (a constant's file spells it in camelCase); a generic helper growing inside another file gets extracted to `utils/<area>/<fn>.ts` with a focused test when it can fail. Deep relative imports, no barrels. Types never live inline in implementation files (a React component's own `<Name>Props` is the one exception); a feature's own contract types live in its `@types/` folder, while types shared across features live under `packages/explorer/src/@types/`. An `@types/` folder is sub-foldered by concern, with the concern names of the source folders it serves (`@types/<area>/`).
