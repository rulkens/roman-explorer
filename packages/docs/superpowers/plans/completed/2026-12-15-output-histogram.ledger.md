# SDD ledger: 2026-12-15-output-histogram

Plan: packages/docs/superpowers/plans/2026-12-15-output-histogram.md · Branch: feat/output-histogram · Worktree: .claude/worktrees/agent-a3a0b6a797620388a
Base: 9aa0bb5 (main, WESL migration) · docs 3af6083
Pre-start answers (coordinator, 2026-12-15): parallelism 1 plan; gates = typecheck, full suite, gpu-check + seam-check identical to baseline except new histogram cases, frame cost before/after. Execution shape: coordinator asked for a fresh implementer and a fresh reviewer per task.
Dev server: own Vite on [::1]:5191 (never :5173/:8787).

## Dispatches
Baseline (9aa0bb5 + docs): typecheck clean; vitest 197 files / 697 tests pass; gpu-check 74 PASS 0 FAIL (Apple metal-3); frame-cost fov0.5 chroma-on 6.226 ms / off 5.439; fov0.05 on 6.619 / off 5.767. seam-check 748/748 PASS (needs packages/explorer/public/data/coverage.moc.json copied in: gitignored, absent in a fresh worktree)
- T1 · sonnet · 3af6083→bfc63ce · done (implementer: typecheck, conventions, gpu-check 74 PASS) · 8 tool calls
- T1 review · opus · 3 minor (stale header, README, three gpu-check callers bypassing encodeOutput) · fixed inline by controller in 8ae1ca4; gpu-check 74 PASS
- T2 · sonnet · bfc63ce→f9aad10 · done (typecheck, conventions, 1728 screenshot) · 15 tool calls
- T2 review · opus · clean; pre-existing: DEBUG_KEYS in component constants (container-only), inline layers item type in DebugToolbarProps → backlog
- T3 · sonnet · 8ae1ca4→514ba92 · done; deviation: one-line type docs made multi-line (typeDocs test) · 7 tool calls
- T3 review · opus · dispatched on 8ae1ca4..37cb0a5 (37cb0a5 = controller's READBACK_INTERVAL_MS comment fix)
- T4 · sonnet · dispatched at 37cb0a5
- T3 review · opus · clean (nits only: comments in histogram.constants.ts point at Task 5's display.wesl row + mirrors → T5 brief)
- T4 · sonnet · 37cb0a5→be559e5 · done; HISTOGRAM_BYTES local in factory (constantsInConstantsFiles) · 7 tool calls
- T4 review · opus · dispatched
- T4 review · opus · 1 medium (Task 5/8 'Verify. Commit.' ticked by mistake), 4 low/nit (SCREAMING local, green unasserted, dedupe swallows a reading before subscribe, unsubscribe returns boolean) · fixed inline by controller
- T5 · opus · dispatched at a108f4f
- T5 · opus · STOPPED by the frame-cost gate (owner ruling 5): fov0.5 off 5.439→8.192/8.323, on 6.226→11.534/11.338; fov0.05 off 5.767→8.651/9.044, on 6.619→11.338/11.272. Atomics off → off 5.636/on 6.488 (cause = atomicAdd contention). Otherwise green: typecheck, 92 targeted tests, gpu-check 79 PASS. Work left uncommitted in worktree; patch at scratchpad/hist/t5-wip.patch. Reported to coordinator; awaiting ruling.
- Owner ruling 6 (via coordinator): option (b), compute count pass at readback through shared outputColour. Docs updated in f51df46 (spec C1/C10/Risks, plan Task 5 rewritten, Task 6 wiring). Vite restarted on [::1]:5191 (task bbn6ax8v9).
- T5 redo · opus · dispatched at f51df46 (from the WIP in the worktree)
- T5 redo · opus · f51df46→68c8bab · done: gpu-check 80 PASS (pre-existing identical), frame-cost fov0.5 on 6.226/off 5.571 (main 6.226/5.439), fov0.05 6.226/5.833 (main 6.619/5.767); histogram-count-cost 0.590 ms. Deviations: no explicit workgroup zeroing; CheckPipelines +outputLayout +histogramCount; count-cost in frameCostCheck excl. staging copy; vite-env GPUShaderStage.COMPUTE
- T5 review · opus · dispatched; T6 · opus · dispatched at 68c8bab (parallel)
- T5 review · opus · clean + low/nits (bins table home, 'one word per tile' wording, count-cost claims clear, outputOnto readback unused by most callers (left), Task 4 plan note, fragment clipLevels guard (skipped: frame-cost in noise)) · fixed inline 969f817
- T6 · opus · 68c8bab→999ca16 · done: suite 198/712 pass, gpu-check 80 PASS (frame-cost noisy under parallel load: on 6.42/off 6.55; count-cost 0.52), live headless histograms arrive, no validation errors. Deviation: tightened uniform helper + view buffers map to stay at 248 lines
- T6 review · opus · dispatched; T7 · opus · dispatched at 969f817 (parallel)
- T6 review · opus · clean; low: MosaicOverlay.subscribe doc omits the re-send to a new listener (fix after T7); notes for T8: first reading can be all-zero (total 0)
- T7 · opus · 969f817→1d62f00 · done: suite 200/718 pass. Deviations: histogramMeasured returns new state (readonly arrays vs immer draft); streamHistogramSaga private in followHistogramSaga.ts
- T6 review fix inline (subscribe doc)
- T7 review · opus · dispatched; T8 · sonnet · dispatched (parallel)
- T7 review · opus · clean; nit: histogramMeasured can stay void via RTK's Draft cast (apply after T8)
- T8 · sonnet · 7bb669b→12bfcc4 · done: suite 203/724; screenshots scratchpad/hist/t8/; FINDING: at 400 wide with Debug open the column overlaps the area panel (y≈300 vs ≈385). Deviations: section not Panel (header removed, step 8); RGB_CHANNELS/CLIP_SIDES/NO_BREAK_PERCENT in histogram.constants; ClipToggle effect clears hover on disable; preview mouse-only
- T7 review nit applied inline (Draft cast)
- seam-check at 671981d: 748/748 PASS, identical to baseline (one offsets line differs only in key order)
- T8 review · opus · 1 major (400-wide column overlaps area panel in default state; pre-existing at 667 tall, worsened), minors (ClipToggle effect, grid placement/plate width, width jump, module-level destructure, styles.label, hover outranks pressed), re-shoot states
- T8 fix wave · sonnet · dispatched at 671981d
- T8 fix wave · sonnet · 671981d→4f699af · all 7 fixed; screenshots scratchpad/hist/t8b/ (controller looked at 400x800 pinned, 1400 hover-whites, 400x667 empty-with-pin+Debug: no overlap)
- Final gates at 4f699af: typecheck clean; vitest 203 files / 724 tests pass; gpu-check 80 PASS 0 FAIL, pre-existing lines identical; frame-cost noisy under the auditor's load (fov0.5 on 7.012/off 5.374; fov0.05 6.816/6.816) → rerun when idle; histogram-count-cost 0.590 ms; seam-check 748/748 identical
- deletion-audit · opus · dispatched over origin/main..4f699af
- deletion-audit · opus · ~50-75 LOC; item 1 (encodeOutput) needs ruling → PR; items 2B-9 safe-now → fix agent dispatched. Report: deletion-audit-main-4f699af.md
- A/B frame-cost (temp main worktree on :5192, interleaved, same machine, busier than baseline): fov0.5 main on 8.585/8.651 off 7.537/7.668 vs branch on 8.716/9.044 off 7.995/7.602; fov0.05 main 9.044/8.323 ×2 vs branch 8.978/8.258, 9.306/8.258; quantum 0.131 ms → within noise (mean +0.2 ms at fov0.5, mixed sign). histogram-count-cost 0.590 ms every run. Temp Vite stopped, worktree removed.
- deletion pass · sonnet · 4f699af→1beceb4 · +81/-119; suite 203/724; gpu-check 80 PASS
- Final at 1beceb4: build OK; seam-check 748/748 identical; /feature-done READY (35/35 boxes, no TODOs; unexpected files: App.module.css overlap fix, vite-env.d.ts COMPUTE, gpu-check CheckPipelines/timeFrame/frameCostCheck, tests/mosaic/histogram/histogramOf.ts helper; needs ruling: encodeOutput deletion; browser states not reached: lost GPU, touch tap, live look-slider drag)
- Completion: plan + spec moved to */completed/, ledger archived; PR next
- Owner ruling 7 (pre-merge): encodeOutput deleted; frame loop and gpu-check call encodeFullscreen directly
