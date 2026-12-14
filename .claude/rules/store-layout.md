---
paths:
  - "packages/explorer/src/store/**"
  - "packages/explorer/src/components/containers/**"
---

**The store is laid out by slice** (owner rule, 2026-12-12). `store/<slice>/` holds the slice, its constants, its sagas and its selectors. A saga lives with the slice it writes (`mosaicSaga` puts only mosaic actions, so it is in `store/mosaic/`, however many slices it reads through selectors); one that writes none lives with the one slice it reads. Sagas that write several slices, or write none and read several, and selectors that cross slice boundaries, live in `store/@global/sagas/` and `store/@global/selectors/` (one selector per file, however few), with `rootSaga` and its helpers in `sagas/`; `store/@global/hooks.ts` holds the typed hooks. The slice state shapes live in `@types/store/slices/`, the area panel's containers in `components/containers/areaPanel/`. A constants file that imports the slice's actions is named for its saga (`coverageOpacitySaga.constants.ts`, `mosaicSaga.constants.ts`), because the slice imports `<slice>.constants.ts` and the two would form an import cycle.

**Actions live in `store/<slice>/actions.ts`** (owner rule, 2026-12-12): it destructures the slice's generated actions (`export const { mixChanged } = colorSlice.actions;`) and holds every custom `createAction` for that slice. Everyone imports actions from there, never from `<slice>Slice.ts`, which exports only the slice object; `store.ts` reads `<slice>Slice.reducer`.

**Selectors are named, never inline**: `useAppSelector(selectX)` and `yield select(selectX, ...args)`, never `(state) => state.x`. A slice's selectors go in `store/<slice>/selectors.ts` until there are more than 5; then they move to `store/<slice>/selectors/`, one selector per file, named for the file. A selector that builds a fresh object (`selectSelectedArea`) is for sagas only: under `useAppSelector` it would re-render every time. `tests/conventions/storeLayout.test.ts` enforces it.

**Sagas reach services through the saga context** (owner rule, 2026-12-12), never through a module accessor: `const adapter = yield* contextSaga('skyAdapter')` (`store/@global/sagas/contextSaga.ts`). `@types/store/SagaContext.ts` lists what is in it; `store.ts` provides the skycell cache when it builds the middleware, and `SkyViewContainer` adds the adapter with `sagaMiddleware.setContext` before it dispatches `skyReady`, so every saga started after `skyReady` finds both. A plain helper a saga calls gets the service as an argument. Tests pass fakes in `runSaga({ context })`.

**A saga reads as business logic** (owner rule, 2026-12-12): its body says what happens, in named steps. The steps (sub-sagas, plain helpers) live in a subfolder named for it, its pure helpers in that subfolder's `utils/`: `store/mosaic/mosaicSaga.ts` is the loop, `store/mosaic/mosaicSaga/` holds `currentPlanSaga`, `showPlanSaga`, `streamLevelsSaga`. State its steps share is an explicit object, not closure variables.
