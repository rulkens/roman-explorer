# Build progress per Prepare step Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: `superpowers:subagent-driven-development`, under [`sdd-execution.md`](../../conventions/sdd-execution.md) (decided; no other method). Steps use checkbox syntax. Written per [`plan-style.md`](../../conventions/plan-style.md): contract code yes, implementation code no.

**Goal:** each Prepare row (Source, Verify, Mask, Crop, Bin) in the step editor shows a ring with the selected area's progress through that step, summed over the area's coadds, a subtle green check when done, and a tooltip with MB / coadd counts / failure reason. The dev server streams per-coadd build state over server-sent events.

**Architecture:** the server's build board (`packages/data/src/devServer/levels/buildBoard.ts`) is the one home of each coadd's `CoaddBuild`; the build reports stages and bytes into it; `GET /levels/progress?coadds=…` streams snapshots of it. On the client a `buildProgressSource` service wraps one `EventSource`; `followBuildsSaga`, forked per scene by `showPlanSaga`, fills the `builds` slice; `selectPrepStages` sums it into five `PrepStageProgress`; `StepEditor` hands each prep row a `ProgressRing` (shared) inside a `CompactInfoTip` (now top-layer) as the row's `lead`.

**Tech stack:** present only (React 19.2, TS, Redux Toolkit, redux-saga, vitest). No new dependencies. No DOM test environment: pure helpers, sagas and the dev-server harness get tests; components are checked in the browser (Task 14).

**Spec:** [`../../specs/completed/2026-12-13-build-progress-design.md`](../../specs/completed/2026-12-13-build-progress-design.md). Its "Ground preparation" section lists Tasks 1–4, each its own commit, before the feature.

## Global constraints

- Starts after today's uncommitted UI work on `main` is committed (Panel, StepRow switches, step `enabled` flag, reset icons, CSS audit). Task 3 edits `StepRow` and must start from its landed shape.
- `type` aliases, never `interface`. No barrels. One symbol per file in `utils/` and `@types/`. Constants in `<thing>.constants.ts`. Comments per [`comments.md`](../../conventions/comments.md). Store layout per `tests/conventions/` (actions, sagas and named selectors by slice; `store/` holds 11 entries, `builds/` makes 12, the limit).
- Components: load the `create-component` skill first; read [`ui-ux.md`](../../conventions/ui-ux.md) before Tasks 4, 12, 13. Tokens only, logical properties, `style` only for `--*`.
- Tests per [`testing.md`](../../conventions/testing.md): hand-computed expectations, no restated constants. Data tests in `packages/data/tests/devServer/`, explorer tests in `packages/explorer/tests/<area>/`. `npx vitest run <path>` for one file; `npm test` for all (two devServer tests can time out under full-suite load: rerun alone).
- Shared types for the wire live in `packages/data/src/@types/levels/` (exported as `@roman-explorer/data/@types/levels/*`); stage constants in `packages/data/src/devServer/levels/levels.constants.ts` (exported as `@roman-explorer/data/devServer/levels.constants`).
- Screenshots headless with GPU Chromium (`npm run shot`, or a scratch Playwright script that dispatches `selectionChanged` through the app's live store module URL). Leave the dev server running.

## File map

```
packages/data/src/
  @types/levels/build/{BuildStage,BuildPhase,CoaddBuild}.ts                (new)
  @types/devServer/{BuildBoard,BuildReporter}.ts                           (new)
  @types/devServer/{RangeReader,LevelRoute}.ts                             (modify)
  devServer/levels/levels.constants.ts                                     (modify: BUILD_STAGES, progress constants)
  devServer/levels/{buildBoard,progressRoute}.ts                           (new)
  devServer/levels/{levelsPlugin,buildCoaddLevels,httpRangeReader,levelRoutes}.ts (modify)
packages/shared/src/components/common/
  CompactInfoTip/{CompactInfoTip.tsx,CompactInfoTip.module.css}            (modify)
  ProgressRing/{ProgressRing.tsx,ProgressRing.module.css}                  (new)
@types/progress/ProgressStatus.ts                                          (new)
packages/explorer/src/
  processingRecipes/processingRecipes.constants.ts                         (modify: PREP_ROWS → PREP_LABELS)
  components/processingRecipe/StepRow/StepRow.tsx                          (modify)
  components/processingRecipe/StepEditor/StepEditor.tsx                    (modify)
  components/processingRecipe/PrepRing/PrepRing.tsx                        (new: ring + tip + name)
  components/containers/StepEditorContainer.tsx                            (modify)
  components/AreaPanel/MosaicStatus/MosaicStatus.constants.ts              (modify: Drawing)
  @types/levels/build/{BuildProgressSource,PrepStageProgress}.ts           (new)
  @types/store/{BuildsState,SagaContext}.ts                                (new / modify)
  @types/levels/LevelSource.ts                                             (modify)
  store/mosaic/mosaicSaga/utils/nextRequests.constants.ts                  (modify)
  services/buildProgressSource/{buildProgressSource.ts,buildProgressSource.constants.ts} (new)
  services/levelSource/levelSource.ts                                      (modify)
  store/builds/{buildsSlice,actions,selectors,builds.constants}.ts                          (new)
  store/builds/followBuildsSaga.ts                                         (new)
  store/mosaic/mosaicSaga/showPlanSaga.ts                                  (modify)
  store/store.ts                                                           (modify)
  utils/levels/{stageFraction,prepStages}.ts                               (new)
  utils/levels/build/{prepTipText,prepTipText.constants}.ts                (new; utils/levels is at the folder limit)
  utils/mosaic/planCoadds.ts                                               (new)
```

---

## Ground preparation (own commits, first)

### Task 1: Prep stages become shared data

**Files:** `packages/data/src/@types/levels/build/BuildStage.ts` (create), `packages/data/src/devServer/levels/levels.constants.ts` (modify), `packages/explorer/src/processingRecipes/processingRecipes.constants.ts` (modify), `packages/explorer/src/components/processingRecipe/StepEditor/StepEditor.tsx` (modify)

**Contract:**
```ts
export type BuildStage = 'source' | 'verify' | 'mask' | 'crop' | 'bin';
export const BUILD_STAGES: readonly BuildStage[] = ['source', 'verify', 'mask', 'crop', 'bin'];
export const PREP_LABELS: Record<BuildStage, string> = { source: 'Source', verify: 'Verify', mask: 'Mask', crop: 'Crop', bin: 'Bin' };
```

- [x] Replace `PREP_ROWS` with `PREP_LABELS`; `StepEditor` maps `BUILD_STAGES` to rows keyed by stage. Delete `PREP_ROWS`.
- [x] No new test (a constant move; the compiler checks the Record).
- [x] The Prepare rows look exactly as before in the browser. Commit.

### Task 2: One build board replaces `failures` · review: yes

**Files:** `packages/data/src/@types/levels/build/{BuildPhase,CoaddBuild}.ts` (create), `packages/data/src/@types/devServer/BuildBoard.ts` (create), `packages/data/src/devServer/levels/buildBoard.ts` (create), `packages/data/src/devServer/levels/levelsPlugin.ts` (modify), `packages/data/src/devServer/levels/buildQueue.ts` (modify if the running signal needs a hook), `packages/data/tests/devServer/buildBoard.test.ts` (create)

**Contract:**
```ts
export type BuildPhase = 'idle' | 'queued' | 'running' | 'done' | 'failed';
export type CoaddBuild = {
    fileSetName: string;
    phase: BuildPhase;
    stage: BuildStage | null; // running: where; failed: where it stopped; else null
    read: number;             // science-block bytes held so far
    total: number;            // science-block bytes; 0 until the block index is parsed
    reason: string | null;    // failure, cache paths masked with CACHE_LABEL
};
export type BuildBoard = {
    get(fileSetName: string): CoaddBuild | undefined;
    queued(fileSetName: string): void;
    running(fileSetName: string): void;
    stage(fileSetName: string, stage: BuildStage): void;
    read(fileSetName: string, read: number, total: number): void;
    done(fileSetName: string): void;
    failed(fileSetName: string, reason: string): void;
    subscribe(listener: (build: CoaddBuild) => void): () => void;
};
```

**Behaviour:** `queued` resets an entry (read/total 0, stage/reason null). `running` sets phase only. `stage` sets `stage`, phase `running`. `failed` keeps the current `stage`. `subscribe` calls the listener after every change with the new entry. The middleware drops its `failures` map: `ensure` → `queued`; the build wrapper → `running` on entry, `done`/`failed(reasonOf(error))` on settle. The manifest route keeps a route-local `Set<string>` of failures it has answered: board `failed` and not in the set → add, 500 with `reason`; in the set → delete, `ensure` → 202.

- [x] Test `buildBoard queued resets a failed entry` and `buildBoard failed keeps the stage it stopped in` (hand cases).
- [x] Test `buildBoard notifies subscribers with the whole entry`.
- [x] Existing `levelsPlugin.test.ts` cases (202 → 200, failure → one 500 → rebuild) pass unchanged.
- [x] Commit.

### Task 3: StepRow's leading slot gets one owner

**Files:** `packages/explorer/src/components/processingRecipe/StepRow/StepRow.tsx` (modify), `StepEditor.tsx` (modify only if a call site needs it)

**Contract:** the slot props become a union, so a row has the switch or caller content, never both:
```ts
type StepRowLead =
    | { readonly onEnable: (on: boolean) => void; readonly lead?: never }
    | { readonly lead?: ReactNode; readonly onEnable?: never };
export type StepRowProps = StepRowLead & { /* label, enabled, open, idleNote, onToggle, reset…, children: unchanged */ };
```
Absent `lead` and `onEnable` → the hidden "Always on" (today's look).

- [x] No new test (a props-shape change; the compiler enforces it).
- [x] Render and prep rows look as before (browser, Task 14).
- [x] Commit.

### Task 4: CompactInfoTip renders in the top layer

**Files:** `packages/shared/src/components/common/CompactInfoTip/CompactInfoTip.tsx` (modify), `CompactInfoTip.module.css` (modify)

**Behaviour:** the tip is a `popover="manual"` element shown on the wrapper's pointer enter / focus-in and hidden on leave / focus-out / Escape, a hovered tip also closes on Escape wherever focus is (a capture-phase document listener while open), positioned with CSS anchor positioning (a per-instance `anchor-name` from `useId` as a `--*` custom property; `anchor()` insets from `align`; above the control, `position-try-fallbacks: flip-block`). Same look and props. As landed: the deletion audit at `/feature-done` dropped `placement` and centre alignment (no caller set them); `align` is now required, `start` or `end`. Pattern to follow: `packages/explorer/src/components/FilterChart/FilterColourMenu/FilterColourMenu.module.css` (anchor) and skymap's `src/components/InfoTip/InfoTip.module.css` (fallback cells, `@starting-style` fade).

- [x] No unit test (no DOM env). In the browser (Task 14): Slider never used CompactInfoTip, so its own popover is untouched; checked a base-branch CompactInfoTip (Luminance's Filter select) instead; a tip on a control at the top edge of a scrolled `PanelContent` is not clipped. Screenshot both.
- [x] Commit.

---

## Feature

### Task 5: RangeReader reports read progress

**Files:** `packages/data/src/@types/devServer/RangeReader.ts` (modify), `packages/data/src/devServer/levels/httpRangeReader.ts` (modify), `packages/data/tests/devServer/httpRangeReader.test.ts` (modify)

**Contract:** `read(url: string, start: number, endInclusive: number, onRead?: (read: number) => void): Promise<Uint8Array>`; `read` is the bytes held across all parts, absolute; a retried part restarts its own count at 0.

- [x] Test `onRead ends at the range length` (multi-part read against the existing fake).
- [x] Test `onRead falls back when a part is retried, then reaches the length` (fake that fails one part once).
- [x] Commit.

### Task 6: The build reports its stages · review: yes

**Files:** `packages/data/src/@types/devServer/BuildReporter.ts` (create), `packages/data/src/devServer/levels/buildCoaddLevels.ts` (modify), `levelsPlugin.ts` (modify: pass the board's per-coadd reporter), `packages/data/tests/devServer/buildCoaddLevels.test.ts` (modify)

**Contract:** `type BuildReporter = { stage(stage: BuildStage): void; read(read: number, total: number): void }`; `buildCoaddLevels(coadd, reader, store, logger, report)`.

**Stage boundaries (in order):** `source` before the size/tail/tree reads; `read(0, total)` once the block is known, then the science read's `onRead`; `verify` before the MD5 (lz4 decode belongs to verify); `mask` before the saturation pass; `crop` before `cropCore`/`cutEdges`; `bin` before the pyramid (the disk write belongs to bin). Keep the one-buffer-per-frame memory rule in the function's header comment intact.

- [x] Test `buildCoaddLevels reports every stage in order` (recording reporter, `syntheticCoadd.ts`): `['source','verify','mask','crop','bin']`.
- [x] Test `buildCoaddLevels reports reads ending at the block size`.
- [x] Commit.

### Task 7: The progress stream · review: yes

**Files:** `packages/data/src/@types/devServer/LevelRoute.ts` (modify), `packages/data/src/devServer/levels/levelRoutes.ts` (modify), `packages/data/src/devServer/levels/progressRoute.ts` (create), `levelsPlugin.ts` (modify), `levels.constants.ts` (modify), `packages/data/tests/devServer/levelRoutes.test.ts` (modify), `packages/data/tests/devServer/progressRoute.test.ts` (create)

**Contract:**

| Item | Value |
| --- | --- |
| Path | `GET /levels/progress?coadds=<fileSetName>,…` (`PROGRESS_SEGMENT = 'progress'`), parsed before the `/:program/` patterns; the query is read from `req.url`, since the middleware matches on the pathname |
| Validation | every name matches `FILE_SET_PATTERN`, 1 ≤ count ≤ `MAX_PROGRESS_COADDS` (128), else 400 |
| Headers | `200`, `Content-Type: text/event-stream`, `Cache-Control: no-cache`, `Connection: keep-alive`; never gzipped, no `Content-Length` |
| Snapshot | on connect, one `event: build` + `data: <CoaddBuild JSON>` per name: manifest on disk → `phase: 'done'`; board entry; else `phase: 'idle'` |
| Updates | `event: build` on every board change for a watched name; `read` changes at most every `PROGRESS_THROTTLE_MS` (250) per coadd, a phase or stage change at once (and flushes the pending read) |
| Keepalive | `: keepalive` every `PROGRESS_KEEPALIVE_MS` (15000) |
| Close | client disconnect unsubscribes from the board and clears timers |

`LevelRoute` gains `{ kind: 'progress' }`.

- [x] Test `parseLevelRoute reads /levels/progress`.
- [x] Test `progress snapshot says done for a cached coadd and idle for an unknown one` (harness with temp cache).
- [x] Test `progress streams a cold build's stages in order and its reads up to the total` (fake S3; collect events until `done`).
- [x] Test `progress answers 400 for a bad name`.
- [x] Commit.

### Task 8: Client progress source

**Files:** `packages/explorer/src/@types/levels/build/BuildProgressSource.ts` (create), `packages/explorer/src/services/buildProgressSource/buildProgressSource.ts` (+ `.constants.ts`) (create), `packages/explorer/src/@types/store/SagaContext.ts` (modify), `packages/explorer/src/store/store.ts` (modify)

**Contract:**
```ts
export type BuildProgressSource = {
    subscribe(coadds: string[], onBuild: (build: CoaddBuild) => void): () => void;
    whenSettled(fileSetName: string, signal: AbortSignal): Promise<void>; // resolves on phase done | failed
};
```
One `EventSource` per `subscribe`; `whenSettled` resolves on a `done`/`failed` event that arrives after the call (one seen before is stale: the caller just got a 202) and rejects on abort; a settle during a poll's fetch round trip waits for the timer. `SagaContext.buildProgressSource: BuildProgressSource | null`, `import.meta.env.DEV ? createBuildProgressSource() : null` beside `levelSource`.

- [x] No unit test for the `EventSource` wrapper (no DOM env); covered by Tasks 10 and 14.
- [x] Commit.

### Task 9: `builds` slice and the stage sums · review: yes

**Files:** `packages/explorer/src/@types/store/BuildsState.ts`, `@types/levels/build/PrepStageProgress.ts`, `store/builds/{buildsSlice,actions,selectors,builds.constants}.ts`, `utils/levels/{stageFraction,prepStages}.ts`, `utils/mosaic/planCoadds.ts` (create); `store/store.ts` (modify; `RootState` is inferred from it, so untouched); tests `packages/explorer/tests/levels/build/{stageFraction,prepStages}.test.ts`, `tests/mosaic/planCoadds.test.ts` (create); `tests/levels/levelSource.test.ts` moves to `tests/services/` (folder-size limit)

**Contract:**
```ts
export type BuildsState = Record<string, CoaddBuild>; // keys: the watched coadds
// actions: buildsWatched(fileSetNames: string[]) → keeps the entry of a name still watched, an idle entry for a new one, drops the rest; buildArrived(CoaddBuild) → replaces one entry, ignored if not watched
export type PrepStageProgress = {
    stage: BuildStage; fraction: number; status: ProgressStatus;
    coaddsPast: number; coaddsTotal: number; read: number; total: number;
    sizesKnown: boolean; // every build done or with total > 0 (a cached coadd is done with total 0)
    coaddsFailed: number; // builds that failed at this stage (stage null counts as source)
    reason: string | null; // the first failure's
};
export function stageFraction(build: CoaddBuild, stage: BuildStage): number;
export function prepStages(builds: CoaddBuild[]): PrepStageProgress[] | null; // null for []
export function planCoadds(plan: MosaicPlan): CoaddRef[];                    // tiles' layer coadds, deduped by fileSetName, in tile order
export const selectPrepStages: (state: RootState) => PrepStageProgress[] | null; // createSelector over the slice
```

**Rules:** `stageFraction` = 1 when `phase === 'done'` or the build's `stage` comes after this one in `BUILD_STAGES`; `read / total` when running this stage and it is `source` (0 when `total` is 0); else 0 (failed at this stage → 0). `fraction` = mean of `stageFraction` over builds. `coaddsPast` = builds with fraction 1 for the stage. `read`/`total` = sums over builds (Source tooltip). `status`: any build failed with `stage` = this → `failed`; else `fraction === 1` → `done`; else any build running this stage → `running`; else `pending`. `reason`: the first failed build's reason at this stage.

- [x] Test `stageFraction is 1 past a stage, a byte fraction in source, 0 before` (hand cases incl. `total` 0).
- [x] Test `prepStages averages over coadds and marks a stage done only at 1` (one done + one at 50 % source → source 0.75, verify 0.5).
- [x] Test `prepStages marks a stage failed and carries the reason`.
- [x] Test `prepStages is null for no coadds`.
- [x] Test `planCoadds dedupes a coadd two tiles share`.
- [x] Commit.

### Task 10: `followBuildsSaga`, forked per scene · review: yes

**Files:** `packages/explorer/src/store/builds/followBuildsSaga.ts` (create), `packages/explorer/src/store/mosaic/mosaicSaga/showPlanSaga.ts` (modify), root saga only if sagas register by slice (check `rootSaga`), `packages/explorer/tests/store/followBuildsSaga.test.ts` (create; `tests/sagas/` is at the folder-size limit), `tests/sagas/mosaicSaga.test.ts` (modify)

**Behaviour:** `followBuildsSaga(coadds: string[])` puts `buildsWatched(coadds)`; with names and a non-null `buildProgressSource` it subscribes through an `eventChannel`, puts each `buildArrived`, and unsubscribes in `finally` (cancellation). `showPlanSaga` forks it first thing for every plan: names = `planCoadds(plan)` fileSetNames when the plan streams floats and `levelSource` exists, else `[]` (so capped, empty and previews-only scenes clear the slice). `mosaicSaga`'s cancel of the run closes the stream.

- [x] Test `followBuildsSaga watches the plan's coadds and forwards events` (fake source: emit two events → two `buildArrived`).
- [x] Test `cancelling followBuildsSaga unsubscribes` (fake source records the unsubscribe).
- [x] Test `a previews-only scene watches nothing` (through `showPlanSaga` with the existing mosaic saga harness, `buildsWatched([])`).
- [x] Commit.

### Task 11: The manifest wait ends on settled

**Files:** `packages/explorer/src/services/levelSource/levelSource.ts` (modify), `store/store.ts` (modify: pass the progress source), `packages/explorer/tests/services/levelSource.test.ts` (modify or create)

**Contract:** `createLevelSource(fetcher = fetch, settled?: (fileSetName: string, signal: AbortSignal) => Promise<void>)`; between 202 polls the wait is `race(timer(backoff), settled(fileSetName))`, the timer unchanged as the fallback.

- [x] Test `manifest polls again as soon as settled resolves` (fake fetcher 202 then 200; `settled` resolves before the backoff → the second fetch happens before the timer).
- [x] Commit.

### Task 12: `ProgressRing` (shared)

**Files:** `packages/shared/src/components/common/ProgressRing/{ProgressRing.tsx,ProgressRing.module.css}` (create)

**Contract:**
```ts
export type ProgressRingProps = {
    readonly fraction: number; // 0–1
    readonly status: ProgressStatus; // shared/@types/progress/ProgressStatus: 'pending' | 'running' | 'done' | 'failed'
    readonly name: string;     // aria-label: what is progressing, e.g. the step's label
    readonly label: string;    // aria-valuetext, e.g. the tooltip text
};
```
**Look and behaviour:** SVG track + arc, 16 px (the switch's height), its hover and tap target grown to 24 px; the arc's `stroke-dashoffset` reads `--progress` (set via `style` as a custom property) and transitions over `--duration-base`, none under `prefers-reduced-motion`. `done`: arc replaced by a small check in `--color-status-good`, faded in. `failed`: "!" in `--color-status-bad`. `pending`: track only. `role="progressbar"`, `aria-label={name}`, `aria-valuemin={0}`, `aria-valuemax={100}`, `aria-valuenow={Math.round(fraction * 100)}`, `aria-valuetext={label}`, `tabIndex={0}`, visible `:focus-visible` ring. Tokens only.

- [x] No unit test (presentational, no DOM env); checked in Task 14.
- [x] Commit.

### Task 13: Rings in the Prepare rows; footer copy

**Files:** `packages/explorer/src/utils/levels/build/{prepTipText,prepTipText.constants}.ts` (create), `packages/explorer/tests/levels/build/prepTipText.test.ts` (create), `components/processingRecipe/PrepRing/PrepRing.tsx` (create), `components/processingRecipe/StepEditor/StepEditor.tsx` (modify), `components/containers/StepEditorContainer.tsx` (modify), `components/AreaPanel/MosaicStatus/MosaicStatus.constants.ts` (modify)

**Contract:** `prepTipText(p: PrepStageProgress): string`; StepEditor prop `prepStages: PrepStageProgress[] | null` (container: `useAppSelector(selectPrepStages)`); each prep row gets `lead={<PrepRing progress name={PREP_LABELS[stage]} />}` when non-null, nothing otherwise. `PrepRing` builds the text once and renders a `CompactInfoTip` (`align="start"`) around a `ProgressRing`.

**Tip text (hand-checked in tests; MB = bytes / 1e6, one decimal under 10, else whole):**
- source, all totals known: `120 of 340 MB · 3 of 12 coadds`
- source, some totals unknown (any watched build with `total` 0 and not done): `120 MB so far · 3 of 12 coadds`
- other stages: `7 of 12 coadds`
- pending with nothing past: `Waiting · 0 of 12 coadds`
- any failure appends ` · 1 failed: <reason>`

Footer: `loadingText` → `Drawing ${done} of ${total} tiles · previews shown`; `PROGRESS_LABEL` → `Drawing tiles`. `RETRY_LABEL` stays.

- [x] Tests for each tip-text case above.
- [x] Commit.

### Task 14: Browser check

**Files:** none (scratch script in the session scratchpad)

- [x] At 1728 and 400, with an area selected, screenshot: a cold area mid-download (Source arc partial, tooltip with MB), all done (five checks), a cached area (checks at once), a failure (point a coadd at a missing file via a fake, or note if unreachable — unreachable: the live dev server has no fake, so the "!" state is unshot), previews-only (more than 16 skycells: no rings), the tooltip on the Source row with the step list scrolled (not clipped).
- [x] Keyboard: Tab reaches each ring and shows its tip; Escape hides it.
- [x] Reduced motion: the arc jumps without transition.
- [x] The image appears within about a second of the last check (the settled wake-up).

## Definition of Done

- **Deliverables:** `BuildStage`/`BUILD_STAGES`, `CoaddBuild`, `createBuildBoard`, `GET /levels/progress` SSE route, `RangeReader` `onRead`, `BuildReporter` in `buildCoaddLevels`; `buildProgressSource` service; `builds` slice with `buildsWatched`/`buildArrived` and `selectPrepStages`; `followBuildsSaga` forked by `showPlanSaga`; `stageFraction`, `prepStages`, `planCoadds`, `prepTipText`; shared `ProgressRing`; top-layer `CompactInfoTip`; `StepRow` union slot; footer says "Drawing".
- **Observable behaviours:** selecting a cold area shows the Source ring filling with an MB tooltip, then Verify → Bin checks in coadd steps; a cached area shows five checks at once; a failed coadd shows "!" with its reason in the tooltip; previews-only and production builds show no rings; tooltips are not clipped by the scrolling step list; Tab reaches every ring; the image follows the checks without a polling delay.
- **Deferred:** download speed and time left, per-coadd lists, cancelling builds, progress in a production build, splitting `levelsPlugin.ts` (backlog).
