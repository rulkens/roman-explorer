# Build progress per Prepare step — design

Status: shipped 2026-12-14 (PR #15, `feat/build-progress`) · drafted 2026-12-13 · owner rulings: ask z1eu (area-summed rings, server-sent events, spec + plan + SDD) · builds on the UI-tuning work (PR #14: Panel, StepRow with switches, step `enabled` flag) · plan: [build progress](../../plans/completed/2026-12-13-build-progress.md).

Calls the owner did not make are marked *controller's call* with a one-line reason.

## Intent

**Person and job.** As a visitor who has selected an area, I need to see how far the server has got preparing its full-resolution data, step by step, so that I know whether to wait, and what I am waiting for.

**Why.** A cold coadd takes 10–60 s to prepare (download ~100 MB from MAST, verify, decode, crop, bin) and the panel only says "Building 44 of 80 tiles". The five Prepare rows (Source, Verify, Mask, Crop, Bin) already name the steps but show nothing.

## Goals, non-goals, anti-goals

- **Goals:** one ring per Prepare row showing the selected area's progress through that step, summed over the area's coadds; a subtle green check when every coadd is past it; a tooltip with the numbers that matter (MB for Source, coadds done for the others, a failure reason); the image follows the check without a polling lag.
- **Non-goals:** progress in a production build (there is no server there; rows stay as they are); per-coadd breakdowns in the UI; download speed or time-left estimates; cancelling a build (a build warms the cache, float-tiles ruling).
- **Anti-goals:** a second progress system braided beside the 202 poll or the footer; a spinner; a stage list kept by hand in two packages.

## What each step does in code

Stage boundaries follow `buildCoaddLevels` (`packages/data/src/devServer/levels/buildCoaddLevels.ts`), in order, once per coadd:

| Stage | Code | Cost |
| --- | --- | --- |
| `source` | head reads (size, 16 KB tail for the block index, the YAML tree), then the science block range-read (~100 MB, 16 parts) | ~95 % of a build: seconds to a minute |
| `verify` | MD5 of the block's used bytes against the header, then lz4 decode | ~100 ms |
| `mask` | saturated cores to +Infinity over the whole source; NaN stays no data | tens of ms |
| `crop` | `cropCore` (100 px border off, 4800 core) and `cutEdges` | tens of ms |
| `bin` | the level pyramid, chunks, histogram, σ grids, and the disk write | ~0.5–3 s |

*Controller's call:* decode belongs to `verify` (it runs inside `decodeSource` straight after the MD5) and the disk write to `bin` (the write is the tail of making levels), so every millisecond of a build is in exactly one stage. The honest consequence: only `source` has a progress curve; `verify`, `mask` and `crop` flip from empty to done per coadd, so their rings rise in coadd-sized steps.

## Ground preparation

Checked with `refactor-ground` (2026-12-13; resolved, see Open questions). No persisted format or external reader is involved (the SSE route and the build board are dev-server-only), so there is no compatibility tension; the greenfield shape (a per-coadd build state map, full snapshots on the wire, area sums derived on the client) and the sketch agree, except where the incumbent hides state the feature needs. Four prep commits, each its own diff, before the feature:

1. **The prep stages become data shared by server and UI.** Today `PREP_ROWS = ['Source', 'Verify', 'Mask', 'Crop', 'Bin']` (`packages/explorer/src/processingRecipes/processingRecipes.constants.ts:36`) is a label list; the server has no stage names. Matching server stage ids to these labels would be a second hand-kept list. Prep: `BuildStage` (`packages/data/src/@types/levels/build/BuildStage.ts`) and `BUILD_STAGES` (in `packages/data/src/devServer/levels/levels.constants.ts`, already exported as `@roman-explorer/data/devServer/levels.constants`); explorer keeps the labels as `PREP_LABELS: Record<BuildStage, string>` and `StepEditor` maps `BUILD_STAGES`. A new stage is one union member plus one label, and the compiler finds the missing label.
2. **One build board replaces the middleware's `failures` map.** `levelsMiddleware` (`levelsPlugin.ts:84`) keeps failure reasons in a private `Map` for the 500-once rule, and the queued/running distinction lives inside `createBuildQueue`/`createLimiter` where nothing can read it. Adding a progress map beside `failures` would be a mirror. Prep: `createBuildBoard()` (`packages/data/src/devServer/levels/buildBoard.ts`), the one home of each coadd's build facts (`CoaddBuild`, below) and of their transitions: `queued` (on `ensure`), `running` (when the limiter grants the slot), `done`, `failed(reason)`; callers signal, the board owns the rules. The 500-once rule is delivery bookkeeping, not a build fact, so it stays in the manifest route as a `Set` of failures already answered (replacing the delete-on-read of `failures`): failed and not yet answered → 500; failed and answered → forget the answer, `ensure` again. Behaviour unchanged; existing `levelsPlugin` tests stay green.
3. **StepRow's leading slot gets one owner.** `StepRow` renders `onEnable ? switch : hidden "Always on"` in its leading `.mark` slot (`StepRow.tsx`); a ring would be a third branch on that discriminant. Prep: the slot's props become a union, `{ onEnable } | { lead?: ReactNode }`, so a row has either the switch or caller content, never both (absent `lead`: the hidden "Always on", so render steps look the same). Lands after the in-flight reset-icon work on StepRow.
4. **CompactInfoTip renders in the top layer.** Today it is `position: absolute` inside a relative wrapper (`packages/shared/src/components/common/CompactInfoTip/CompactInfoTip.module.css`), so inside `PanelContent`'s scroll box (`overflow-y: auto`) a tip on the Source row is clipped. Prep: the tip becomes a `popover="manual"` shown on hover/focus and placed with anchor positioning (as `FilterColourMenu` already is), so it escapes the scroll clip and the glass panel's containing block. Its one user (Slider's value tip) keeps its look.

**Growth after prep:** a reporter and a read-progress callback threaded into the build; a `progress` variant of `LevelRoute` (parsed before the `/:program/` patterns) and one SSE handler file; `CoaddBuild` on the wire; a `buildProgressSource` service, a `builds` slice, one saga forked per scene and one selector; a shared `ProgressRing`; `StepEditor` passes a ring as each prep row's `lead`; `levelSource`'s poll wait ends early on a settled event.

**Considered and dropped:** a `selectAreaCoadds` selector re-deriving the plan beside `currentPlanSaga`. The plan already has a home on the saga side (`currentPlanSaga`, with the skycell cache injected through the saga context, which ten saga tests rely on), so a selector would be a second derivation of it. Instead the saga that knows the plan subscribes, and the `builds` slice's keys are the watched set.

**Adjacent, not in this work (backlog):** `levelsPlugin.ts` is 181 lines and mixes cache stats, memory logging and routing; split it if the SSE route pushes it past 250.

## Contracts

**Wire state per coadd** (`packages/data/src/@types/levels/build/CoaddBuild.ts`), sent whole every time, so the client replaces rather than merges:

| Field | Type | Meaning |
| --- | --- | --- |
| `fileSetName` | `string` | the coadd |
| `phase` | `'idle' \| 'queued' \| 'running' \| 'done' \| 'failed'` | lifecycle; `idle`: not cached and not asked for yet |
| `stage` | `BuildStage \| null` | where the build is (`running`) or stopped (`failed`); null otherwise |
| `read` | `number` | science-block bytes read so far (0 before `source` knows the block) |
| `total` | `number` | science-block bytes, 0 until the block index is parsed |
| `reason` | `string \| null` | the failure, cache paths already masked (`CACHE_LABEL`) |

Lifecycle and position are separate fields, so a failure needs no field of its own: `failed` with `stage: 'verify'` failed in verify.

**SSE route.** `GET /levels/progress?coadds=<fileSetName>,<fileSetName>…` answers `text/event-stream`, never gzipped. Each name must match `FILE_SET_PATTERN`; more than `MAX_PROGRESS_COADDS` (128, a guard on the query, not the client's cap) or a bad name answers 400. On connect it sends one `build` event per requested coadd with its current state (manifest on disk → `done`; board entry; else `idle`), then a `build` event whenever a subscribed coadd changes. Stage changes go out at once; byte updates at most every `PROGRESS_THROTTLE_MS` (250) per coadd. A `: keepalive` comment every 15 s. The board never drives builds: subscribing only observes; builds still start from the manifest request.

**Build hooks.** `RangeReader.read(url, start, end, onRead?: (read: number) => void)` calls `onRead` with the bytes held so far across all parts, an absolute count: a retried part restarts its own count at 0, so the total falls back by itself with no special case. `buildCoaddLevels(coadd, reader, store, logger, report: BuildReporter)` with `BuildReporter = { stage(stage: BuildStage): void; read(read: number, total: number): void }`; the board's per-coadd reporter is passed in.

**Client.** `BuildProgressSource = { subscribe(coadds: string[], onBuild: (b: CoaddBuild) => void): () => void; whenSettled(fileSetName: string, signal: AbortSignal): Promise<void> }` over one `EventSource` (null outside the dev server). `PrepStageProgress = { stage: BuildStage; fraction: number; status: 'pending' | 'running' | 'done' | 'failed'; coaddsPast: number; coaddsTotal: number; read: number; total: number; sizesKnown: boolean; reason: string | null }`, `sizesKnown` true when every build is done or has `total` > 0.

## Store, sagas and services (intent.md)

- **`builds` slice** — facts from the server, not Intent: `Record<fileSetName, CoaddBuild>`, whose keys are the watched coadds. One writer, `followBuildsSaga`: `buildsWatched(fileSetNames)` keeps the entry of a name still watched (so a restarted scene's checks do not blink), adds an `idle` entry per new name and drops the rest; `buildArrived(CoaddBuild)` replaces one entry, ignored for a name not watched.
- **`followBuildsSaga(coadds)`** — forked by `showPlanSaga` for every scene, so cancelling the scene (a new selection or mix) closes it. It puts `buildsWatched(coadds)`, where `coadds` are the plan's layer coadds (`planCoadds(plan)`, pure) when the scene streams floats and the level source exists, else `[]`; with names it subscribes through an `eventChannel` and puts each `buildArrived`; its `finally` unsubscribes. `EventSource` reconnects by itself; the server's snapshot on reconnect replaces stale entries, so no event ids are needed.
- **`selectPrepStages`** (`store/builds/selectors.ts`) — `PrepStageProgress[]` in `BUILD_STAGES` order, `null` when the slice is empty (production, previews-only, capped, nothing selected). Per coadd and stage, a pure `stageFraction(build, stage)` gives 1 when `phase` is `done` or the build's `stage` is past this one, `read / total` while running `source` (0 if `total` is 0), 0 otherwise; the ring's `fraction` is the mean over the watched coadds. `status`: `failed` if any coadd failed at this stage, else `done` at fraction 1, `running` if any coadd is running it, else `pending`.
- **`levelSource.manifest`** keeps the 202 poll (it is what starts a build and fetches the manifest) but its wait races the backoff timer against `whenSettled`, so the manifest is fetched as soon as the coadd is `done` or `failed`. The timer stays as the fallback when the stream is down. *Controller's call:* without it the ring shows a check up to 16 s (`MAX_POLL_S`) before the image changes.
- **Footer.** `MosaicStatus` reports drawing (tiles uploaded to the GPU, client-side); the rings report preparing (server-side). Two facts, two sources, so the footer's words change from "Building" to "Drawing" (`loadingText`, `PROGRESS_LABEL`); "Build again" stays, since it does rebuild failed coadds.

## UI

Design brief (ui-ux.md):

```
Person and job: As a visitor with an area selected I need to see how far each Prepare step has got so that I know what I am waiting for.
Surface: sky overlay panel (AreaPanel), inside the step list; the ring sits in each Prepare row's leading slot, where render steps have their switch.
States: no level source (prod) → no rings; previews-only / capped → no rings; pending (idle or queued) → faint track; running → arc grows; done → green check; failed → "!" mark; mixed → arc at the mean, "!" if any failed; cached → check at once; stream lost → last state stays until the reconnect snapshot.
Actions and keys: hover or focus a ring → tooltip; Tab reaches each ring; Escape closes the tooltip. No other action.
Must not cover: the panel header, the step switches, the reset icons.
Widths: 1728 and 400; touch yes (tap focuses the ring, which shows the tip).
Out of scope: speed, ETA, per-coadd lists, cancel.
Report: ui-ux.md self-check, two screenshots per state, one line per check.
```

- **`ProgressRing`** (`packages/shared/src/components/common/ProgressRing/`): props `{ fraction: number; status: ProgressStatus; name: string; label: string }`, `ProgressStatus` being the shared `'pending' | 'running' | 'done' | 'failed'`. An SVG track and arc sized like the step switch's height; the arc reads `--progress` (0–1) through `stroke-dashoffset`. `done` swaps the arc for a small check in `--color-status-good`, faded in; `failed` shows "!" in `--color-status-bad`. The arc animates `stroke-dashoffset` over `--duration-base`, none under `prefers-reduced-motion`. Shape changes with state (track, arc, check, "!"), so colour is never the only signal. `role="progressbar"`, `aria-label` = `name`, `aria-valuemin=0`, `aria-valuemax=100`, `aria-valuenow`, `aria-valuetext` = the tooltip text, `tabIndex={0}`.
- **No flicker** (*controller's call*): the UI renders from the store, never from events, and has no "running" animation of its own, so a stage that passes in milliseconds moves its ring by one coadd step and nothing blinks. `status` turns `done` only at fraction 1, so the check never appears and disappears while coadds remain.
- **Tooltip** (`CompactInfoTip` after prep 4): Source "120 of 340 MB · 3 of 12 coadds"; other stages "7 of 12 coadds"; any failure adds "<n> failed: <reason>" (`coaddsFailed`; a coadd that failed before any stage counts under Source); pending "Waiting · 0 of 12 coadds". Until every coadd's `total` is known, MB shows the known part only ("120 MB so far").

## Testing (testing.md: only what can break)

- `stageFraction` and the summing in `selectPrepStages`: hand cases (before, in, past a stage; `total` 0; failed; a coadd with no entry; mixed cached and cold).
- Build board transitions and the 500-once rule through the existing `levelsPlugin` test harness (fake S3): queued → running each stage → done; a failing read → `failed` at `source` → one 500 → the next request rebuilds.
- SSE route against the fake S3: the snapshot on connect (cached → `done`, unknown → `idle`), stage events in `BUILD_STAGES` order for a cold build, bytes summing to `total`, 400 on a bad name.
- `RangeReader` `onRead`: the last report equals the range length, including after a retried part (which reports a lower count first).
- `levelSource.manifest` wakes on `whenSettled` before the timer.
- No component tests (no DOM test environment); the ring, tooltip and states are checked in the browser at 1728 and 400.

## Risks

- **Bytes after a retry.** A retried part restarts its count, so the Source arc can step back. Rare (3 in 56 builds once); accepted, since a ring that never goes back would lie.
- **Shared dev server.** Several tabs subscribe to the same board; each gets its own stream. Fine for a dev server.
- **Connections in dev.** The progress stream holds one of HTTP/1.1's 6 connections per origin, so of the 2 manifest + 4 chunk requests in flight one waits in the browser's pool.
- **Top-layer tips** depend on anchor positioning (Chrome 125+, Safari 26, Firefox 147+); the app already needs Chromium for WebGPU.

## Open questions

- **Resolved: ground preparation and PR packaging.** The owner's brief ordered the four prep refactors ahead of the feature tasks, and they landed as their own commits (`9976df5`, `d9cb576`, `c1deca4`, `6c8dedc`) on the feature's one PR (#15), not a separate prep PR. Task 3 (`StepRow`'s slot) waited for the UI-tuning rebase, since it edits that branch's `StepRow`.
