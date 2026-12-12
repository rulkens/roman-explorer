---
paths:
  - "packages/explorer/src/store/**"
  - "packages/explorer/src/components/containers/**"
---

**The store is laid out by slice** (owner rule, 2026-12-12). `store/<slice>/` holds the slice, its constants, its sagas and its selectors. A saga that reads or listens to one slice only lives in that slice's folder. Sagas and selectors that cross slice boundaries live in `store/@global/sagas/` and `store/@global/selectors/` (one selector per file, however few), with `rootSaga` and its helpers in `sagas/`. A constants file that imports the slice's actions is named for its saga (`coverageOpacitySaga.constants.ts`), because the slice imports `<slice>.constants.ts` and the two would form an import cycle.

**Actions live in `store/<slice>/actions.ts`** (owner rule, 2026-12-12): it destructures the slice's generated actions (`export const { channelChosen, opacityChanged } = colorSlice.actions;`) and holds every custom `createAction` for that slice. Everyone imports actions from there, never from `<slice>Slice.ts`, which exports only the slice object; `store.ts` reads `<slice>Slice.reducer`.

**Selectors are named, never inline**: `useAppSelector(selectX)` and `yield select(selectX, ...args)`, never `(state) => state.x`. A slice's selectors go in `store/<slice>/selectors.ts` until there are more than 5; then they move to `store/<slice>/selectors/`, one selector per file, named for the file. A selector that builds a fresh object (`selectSelectedArea`) is for sagas only: under `useAppSelector` it would re-render every time. `tests/conventions/storeLayout.test.ts` enforces it.
