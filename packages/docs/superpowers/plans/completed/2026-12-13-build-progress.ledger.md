# SDD ledger — 2026-12-13-build-progress

Plan: packages/docs/superpowers/plans/2026-12-13-build-progress.md
Spec: packages/docs/superpowers/specs/2026-12-13-build-progress-design.md
Worktree: .claude/worktrees/agent-a82017e1e26172600, branch feat/build-progress (from feat/ui-tuning 8ba901a)
Pre-flight answers (from the main session brief): parallelism 1 (this plan only, serial dispatches); no gate beyond typecheck + tests + browser check; no push, no PR.
Order (brief): Tasks 1, 2, 4–12 first; rebase onto feat/ui-tuning before 3 and 13.
Baseline: typecheck green; npm test 163 files / 485 tests green.

## Dispatches
- D1 Tasks 1,2,5,6,7 · opus · 8ba901a→2786f08 · done · turns n/a (not reported). Deviations: wire types in @types/levels/build/ (folder limit); board.queued ignores queued/running (polls call ensure); IDLE_BUILD constant; test helpers moved to tests/devServer/helpers/; extra 500-once test.
- Review T2/T6/T7 · opus · read-only · 2 bugs (SSE close listener attached after await → leak; stale onRead from a failed build's sibling parts lands on the next build), 1 slop (constants grouping), 3 nits (HEAD hangs, stage-order test too loose, pure parse in adapter). Fix round queued for D1 implementer after D2 lands: 1–5; 6 skipped (parseLevelRoute precedent).
- D2 Tasks 8–11 · opus · 2786f08→e1efbff · done · 36 tool uses. Deviations: types under explorer @types/levels/build/; planCoadds in utils/mosaic/; tests relocated for folder limits; builds.constants.ts; no WebGPU overlay → watch nothing. Flagged risk: whenSettled resolves at once on stale "failed" → poll burst.
- Fix round T2/T6/T7 → D1 implementer (resumed). Review T9/T10 · opus · read-only, running in parallel.
- Fix round T2/T6/T7 · opus (D1 resumed) · e1efbff→40cfc32 · done · fixes 1–5; no tests for 1 and 2 (harness cost). D3 Tasks 4,12 · sonnet · from 40cfc32 · running.
- D3 Tasks 4,12 · sonnet · 40cfc32→1048bc3 · done · 11 tool uses. Deviations: Slider never used CompactInfoTip (no consumer until rings); anchor() insets instead of position-area (start/end align). Controller inline 10958c3: focus (any, incl. tap) shows the tip — the brief says touch yes; D3 had excluded touch.
- Review T9/T10 (+T8/T11 context) · opus · read-only · 2 bugs, 2 spec, 2 slop, 2 nits. Fix round → D2 implementer (resumed).
Ruling: whenSettled fires only on settled events after the call — a 202 proves the build live, so a known settled state is stale — cost if wrong: a settle during a fetch round trip waits for the backoff timer (old behaviour).
Ruling: SSE stream's HTTP/1.1 connection recorded as a Risk, lanes unchanged — dev-only, a queued request waits one chunk — cost if wrong: slower manifest lane in dev.
Ruling: buildsWatched keeps entries for names still watched — No-flicker bullet — cost if wrong: a stale check for a moment until the snapshot replaces it.
Ruling: PrepStageProgress gains sizesKnown — sums can't express "every size known" with cached coadds at total 0 — cost if wrong: one more field.
- D2 fix round · opus (resumed) · →7f5dcfa · done. Rebased onto feat/ui-tuning 437611e: clean, typecheck green, 171 files / 508 tests green. Note: feat/ui-tuning now uses CompactInfoTip in StepField, StepRow, Select — Task 4's top-layer tip covers them; check in Task 14.
- D4 Tasks 3,13 · sonnet · →d73a2fa · done · 17 tool uses. Deviation: failure suffix ' · failed: <reason>' without a count (no failure count in PrepStageProgress).
- Task 14 browser check (controller, own Vite :5175, coverage data symlinked from main checkout): cold area ring fills (MB tip), checks at end; cached area 5 checks in ~160 ms; previews-only no rings; tip unclipped in scrolled list; Tab ring→ring with tips; Escape hides; reduced motion transition none; manifest 200 within ~20–220 ms of done. Failure state not reached (no fake in the live server).
- Controller inline fixes from the browser check: 3393662 ring tips align start (off-screen at 400); df1493e open tip takes the first Escape (Escape on a ring cleared the selection); 631851b pending ring keeps its partial arc (ring emptied while a third coadd waited).
- Final review · opus · read-only · 19 findings, no blocker. Fix round → D4 implementer (resumed): 1–15, 17; skipped 16 (not this branch), 18/19 (controller ticks; status at /feature-done). Ruling: 12 (re-render per buildArrived) only via PrepRingContainer if precedent exists, else recorded as risk — StepFields is another agent's file.
- Rebased onto origin/main 7fa867d (git rebase --onto origin/main feat/ui-tuning); final fix round 32b2933..055d067 + 1dfeb08 plan ticks; prettier clean, typecheck green, 172 files / 515 tests, devServer alone 11/52. Re-shot after fixes. Own Vite :5175 stopped; symlink removed.
- /feature-done: typecheck, build, prettier green; 172 files / 515 tests (devServer tests passed in the full run). Deletion audit · opus · read-only, legacy framing · ~22 src + ~12 test LOC safe-now; report in the workspace (deletion-audit-branch.md). Applied 17f4111 (CompactInfoTip placement), 21668ab (centre align), 99f4b7c (one BYTES_PER_MB). Left for ruling: BuildBoard.running, SSE keepalive, HEAD 405 guard, MAX_PROGRESS_COADDS (= 16 skycells × 8 filters), ProgressRing clamp, prepTipText fragments; left as judged: the overlapping stage-order unit test, planCoadds returning names, three restating comments. Plan + spec to completed/, this ledger archived.
