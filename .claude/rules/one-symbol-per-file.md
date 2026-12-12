---
paths:
  - "packages/*/src/**/*.{ts,tsx}"
---

**One symbol per file** in `utils/` and `@types/` (`packages/explorer/src/` and `packages/data/src/` alike): one function per `utils/` file, one type per `@types/` file, filename = the symbol's name (a constant's file spells it in camelCase); a generic helper growing inside another file gets extracted to `utils/<area>/<fn>.ts` with a focused test when it can fail. Deep relative imports, no barrels. Types never live inline in implementation files, neither as aliases nor as inline object types in annotations (a React component's own `<Name>Props` is the one exception; generic arguments are fine); a feature's own contract types live in its `@types/` folder, while types shared across features live under `packages/explorer/src/@types/`. An `@types/` folder is sub-foldered by concern, with the concern names of the source folders it serves (`@types/<area>/`). Vectors and matrices are `Vec2`-`Vec4` / `Mat2`-`Mat4` from `@roman-explorer/shared/@types/math/`, never raw `[number, number]`-style tuples (`tests/conventions/noRawNumberTuples.test.ts` enforces it); `tests/conventions/noInlineTypes.test.ts` enforces the no-inline-types rule.
