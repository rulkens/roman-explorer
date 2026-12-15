# SDD ledger: 2026-12-15-detector-gains

Plan: packages/docs/superpowers/plans/2026-12-15-detector-gains.md · Branch: feat/detector-gains · Worktree: .claude/worktrees/detector-gains
Base: 8acc057 (main) · docs 1aaf6ff
Pre-start answers (coordinator, 2026-12-15): one PR, prep commits first; a fresh implementer and a fresh reviewer per task; gates = typecheck, full suite, seam-check unchanged on the current cache. No Nexus, no token, no Keychain. Never write the shared .data-cache/levels: seam-check runs in a standalone clone (scratchpad/seam/repo) whose cache is a clonefile copy of the 40 seam sets (scratchpad/seam/pristine), reset before each run.

## Dispatches
Baseline (8acc057 + docs): typecheck clean; vitest 203 files / 726 tests pass.
- T1 · sonnet · 1aaf6ff→28b844f · done (typecheck, tests/conventions + tests/stack); no doc refs needed changing · 5 tool calls
- T1 review · sonnet · dispatched; T2 · sonnet · dispatched at 28b844f (parallel)
- T1 review · sonnet · BLOCK: folderSize fails, packages/data/src/utils 13 entries (utils/ was already 12; plan missed it; utils/gains would make 14). Otherwise clean; suite 725/726.
- Ruling: context and gains nest under utils/stack/ (utils/stack/context/, utils/stack/gains/; tests likewise under tests/stack/) — they serve the stack only, and utils/ and tests/ are at or near the cap — cost if wrong: one more move later. Controller applies the move after T2 lands, and fixes plan + spec paths.
Baseline seam-check (clone at 8acc057, pristine seam sets): 748/748 PASS; ngc2862 worst 0.88σ (seam contrast:coarse L3 bg-on 142p27x58y39|x58y40); carina worst 0.67σ (switch balance:fine→switch L2 160m57x56y30); adapter apple metal-3. Log: scratchpad/seam/baseline.log
- T2 · sonnet · 28b844f→2aa8cbe · done (amended once by the implementer for a test-title typo); deviation: resolver called per pixel (shortcut inside) · 8 tool calls. Its test did not typecheck (vi.fn untyped), and it ran tests/conventions from packages/data (no such folder).
- Controller fix a0f4baa: nest utils/context → utils/stack/context (+ tests), type the test's mocks, addVisit reads offsets.combos directly. addVisit bench 25 M px one plane: old 1162 ms, new 621 ms (second runs). Docs 6018ff2: plan/spec paths → utils/stack/{context,gains}.
- T2 review · sonnet · dispatched; T3 · sonnet · dispatched at 6018ff2 (parallel)
- T2 review · sonnet · PASS; low: tests restated the key format → fixed by controller (3ae65d7). Reported 5 failures in a 1102 s full run under load (unnamed); controller reruns the full suite after T3 · 6 tool calls
- T3 · sonnet · 3ae65d7→5d5bca7 · done (typecheck, packages/data/tests + tests/conventions: 73 files/260 tests); deviation: f32 view helper kept in stackVisits (weight block) and duplicated privately in visitScience · 6 tool calls
- T3 review · sonnet · dispatched; T4 · sonnet · dispatched at 5d5bca7 (parallel)
- T3 review · sonnet · APPROVE; low: f32 helper defined twice → controller fix (f32View.ts). Controller also fixed its own 3ae65d7 test (self-referential mock failed typecheck) · 3 tool calls
- T4 · sonnet · ed37571→1daa658 · done (typecheck, data tests + conventions 261/261); deviation: multi-line type doc (typeDocs test)
- T4 review · sonnet · APPROVE; trivia only (lexicographic .sort() in test works by luck, push order within a key untested) — left · 6 tool calls
- T5 · sonnet · 1daa658→81e5c4b · done (typecheck, 261 tests); return key stayed offsets → controller renamed to values (ec13dc3) · 5 tool calls
- T5 review · sonnet · PASS, nits only · 4 tool calls
- T6 · sonnet · ec13dc3→3e06f25 · done (typecheck, 263 tests); deviations: buildPreviews reads the plan before parsing args (errors after the inventory load), SHARD_FLAG constant added. Controller parity: build-index stdout + seed.sql byte-identical old vs new; build-previews bad-region and bad-shard output identical · 8 tool calls
- T6 review · sonnet · APPROVE; lows: args validated after the inventory load (accepted: same output, ~2 s later), awkward `let wanted` in buildPreviews (left) · ~5 tool calls
Prep gate seam-check (clone at 3e06f25, pristine sets): 748/748 PASS, every PASS/FAIL row identical to baseline (diff 0 lines). Log: scratchpad/seam/prep.log
- T7 · opus · 3e06f25→81c8802 · done (typecheck, 263 tests); failing-first: stale-set test got [coadd], plan-lacks test got 200; deviations: createVisitPlanner.ts + inventoryVisits.ts (levelsPlugin at 250 lines), deleted test 'a full build over a stacked preview reads every visit its manifest names', deleted unused coaddRefOf · 22 tool calls
- T7 review · opus · dispatched; T8 · opus · dispatched at 81c8802 (parallel)
- T7 review · opus · APPROVE; minors: deleted chunk-route case only partly covered, plan-retry untested, stale comment, INVENTORY vs INVENTORY_FILE unexplained, import order; plan read outside visitBudget (accepted: once per server) · 7 tool calls → fix round sent to the T7 implementer
- T8 · opus · 81c8802→6b8b495 · done (typecheck, 265 tests); no deviation · 9 tool calls. Controller: parsed 3 real MAST heads (1/1, 9/1, 96/3 members/planes) correctly.
- T8 review · opus · dispatched; T9 · sonnet · dispatched at 6b8b495 (parallel with the T7 fix round)
- T9 · sonnet · 6b8b495→04a0679 · done (typecheck, stack + conventions 79 tests); name pattern inline until gains.constants exists · 6 tool calls
- T9 review · sonnet · dispatched
- T9 review · sonnet · APPROVE; lows: NaN pixel skips the bound check (fine), a 0/NaN gain unguarded (the table is only written by solve-gains, exp(x) > 0 by construction — left) · ~5 tool calls
- T8 review · opus · CHANGES: Important catastrophic backtracking in the members regex ((?: {6,}.*
)*? — 14 deep lines without members never finish); low: [] → ['']; nit: 129-char doc line · 6 tool calls → fix round sent to the T8 implementer
- T7 fix round · opus · 04a0679→1ff9111 · done (271 tests; one flaky first run with 2 unnamed failures while T8's fix was mid-edit, two green reruns)
- T8 fix round · opus · 1ff9111→f00cca5 · done (linear regex, [] → not found, rewrapped; 104 tests). Controller re-parsed the 3 real heads: unchanged.
Full suite at f00cca5: 207 files / 741 tests pass; typecheck clean.
- T10 · opus · dispatched at f00cca5
- T10 · opus · f00cca5→8314bd6 · done (275 tests); bundle shipped the table → LEVEL_MANIFEST_VERSION + LEVEL_BUILD_FIELDS moved to devServer/levels/cache/levelBuild.constants.ts (utils/levels and devServer/levels full); after: dist has no table. Tests in buildCoaddLevels.test.ts (tests/devServer full); synthetic coadd always 3 blocks, member of program 99999
- T10 review · opus · dispatched; T11 · sonnet · dispatched at 6c18b78 (parallel)
- T11 · sonnet · 6c18b78→91ecb03 · done (82 tests); w test bounded, not exact · 4 tool calls
- T11 review · opus · dispatched; T12 · sonnet · dispatched at 91ecb03 (parallel)
- Feature seam-check: clone at 8314bd6 (v8, identity gains), pristine sets → all 40 stale, rebuilt cold with the rule's visits; running
- T10 review · opus · APPROVE; lows: no test of gains on the stacked path (→ fix round to the T10 implementer), docs still place version/fields in levels.constants (controller fixes at /feature-done), import order nits · 13 tool calls
- T11 review · opus · math correct; Important: O(n²) binning (50k samples 1.47 s); minors: w bounds can't catch a dropped bin, count weighting untested, near-zero sxx guard · 13 tool calls → fix round to the T11 implementer
- T11 fix round · sonnet · →49e14ce · done (linear bins, sxx guard, exact w=150, weighting test)
- T12 · sonnet · 49e14ce→aa7cf75 · done (285 tests); smoke: Orion --shard=0/400, 2 pairs, 2 F213 edges (raw 0.902/0.925 → corrected 1.000), 152 s wall (253 s reading, 28 s measuring summed); extra helpers pairObservations/parseObservations/weightedMedian · 14 tool calls
- T12 review · opus · dispatched
- T10 fix round · opus · →d22bca5 · done (stacked-path gains test fails on either pass reverting; import order)
- T12 review · opus · APPROVE + Important: a half-written last line after a kill crashes resume and solve; minors: printed pair direction, no dedup across files, locale sort, README memory/commands, doc drift · 12 tool calls → fix round to the T12 implementer
- T12 fix round · sonnet · →e3e85d1 · done (286 tests)
- Final review · opus · dispatched at 8d57c62
- Final review · opus · APPROVE with fixes: code (stale parseAsdfTree comment, solveGains header/id note, BuildArgs typing + shared shard/args helpers, inline 1e-12, inputGains doc) → fix round; docs (plan file map, spec Growth line, README sync step/memory/stale wording) → controller
- Final fix round · sonnet · 8d57c62→edfc6e7→c0f1f44 · done (two commits: prettier miss); inShard + readBuildArgsOrExit; GAIN_MIN_LEVER kept out of GAIN_MEASURE_CONSTANTS (a degenerate-fit guard, recording it would refuse existing files) — accepted
- Controller docs · →44c8f5f (file map as built, Nexus sync exact, README memory line)
Full suite at c0f1f44: 212 files / 754 tests; typecheck clean.
- Feature seam-check at 8314bd6: 741/748. carina 224 rows byte-identical to baseline (one-visit path, identity gains). ngc2862 7 FAIL (1.1–1.3σ, L3 bg-on, 58y39|59y39): all 12 sets rebuilt as v03+v04 stacks (pristine = 1 visit each) — T7's rule now applies on demand. Isolation run: clone at f00cca5 (T7, no gains), ngc2862 cold → running
- Deletion audit · opus · whole branch at 44c8f5f · ~9 src + 19 test LOC; triage in deletion-audit-branch.md → safe-now fix round (visits fallback, lever test retarget, measureGains comment, CONTEXT_PLANE_BITS) · sonnet · dispatched
- Isolation: clone at f00cca5 (T7 rule, no gains), ngc2862 cold → 741/748, PASS/FAIL rows identical to the feature run (diff 0), and all 2,100 level files of the 12 ngc2862 sets byte-identical to the v8 identity-gain build. So gains=none changes no pixel; the 7 ngc2862 FAILs come from T7 (cold ngc2862 now stacks v03+v04 per the deepest rule; pristine cache held one-visit builds from the manifest bug). Gate read: identity parity PASS; owner note: stacked ngc2862 shows a 1.1–1.3σ L3 seam at 58y39|59y39 once the shared cache rebuilds.
- Audit fix round · sonnet · 44c8f5f→a2ffd14 · done (lever test retargeted: 4 bins one f32 ulp apart, fails with the guard off). Full suite 212/753, typecheck clean, prettier clean.
- Timing sample: `measure-gains Orion --shard=0/36` · 21 pairs, 0 failed, 302 s wall, 881 s reading vs 8 s measuring (summed), peak RSS 2.5 GB; 10 edges, 12 keys, 4 groups. solve on it (scratch, table restored): F062 WFI08/WFI18 raw 0.923 → 1.000; F106 WFI03/WFI04 raw 0.355 (2 edges, d −1.04/−0.75) → corrected 0.917; gains 0.61–1.59 in F106.
- Diagnostic x39y50 F106 (scratchpad/diag/x39y50.log): WFI03 vs WFI04 per-bin ratios 0.18–0.31, not a line through a scale — the two inputs see different sky (b ≈ 2× a at median). pairRatio has no fit-quality or plausibility gate → RISK before the Nexus measure (owner ruling needed: |d| bound, residual gate, or a weighted-median per key pair before the solve).
- Comment audit · sonnet · dispatched at a2ffd14
- Comment audit · sonnet · a2ffd14→f1728e6 · 73 files, 71 clean, 2 fixed (2 deleted in gains.constants, 1 rewrap); gates green
- /feature-done: typecheck + build PASS (dist ships no table), suite 212/753, checkboxes 40/40, no new TODOs, spec has Ground preparation; seam gate read as identity parity (see Isolation). Landing: plan + spec → completed, ledger archived, PR opened, not merged.
- Owner ruling (coordinator): edges must be one scale. Gates · opus · d9a63e8→57e100b (pairRatio rejects bins/lever/slope/scatter/ratio; implausibleGains; 757 tests). Controller docs → 1de3b7f (tarred sync, edge-quality ruling, border-step tools in spec).
- Gated sample (Orion 0/36, 21 pairs, 387 s): 1 edge accepted (F106 WFI03/WFI01 x45y59, d +0.091, w 359; its w 5509 sibling in the same cell rejected for scatter) · rejected 40 bins, 8 scatter, 1 lever. F062 WFI08/WFI18 now rejected (scatter); F062 WFI16/WFI18 not reachable in the sample. Solve: WFI01 0.956, WFI03 1.046.
- Owner ruling 2: raw binned observations, pooled fixed-effects solve · opus · 7808fdc→f25aa9c (756 tests; scatter gated before ratio; GainRejection carries the fit). Controller: solve prints gains before the guard; docs updated.
- Pooled sample (Orion shards 0–2 of 36, 62 pairs, 1 failed, 841 s wall in parallel): 176 observations, 85 key pairs, 39 solved; rejected 15 bins, 15 scatter, 12 lever, 4 ratio. 46 keys, 10 groups; guard trips on 1083/F146/WFI13 0.8415 (chain via 1028 cross-program pairs). F062: only WFI05/06/07 solved; WFI16/WFI18 unreachable (WFI08/WFI18 scatter χ² 25.5, WFI09/WFI18 bins). Every WFI04 pair in F106/F146/F158 fails scatter (WFI03/WFI04 χ² 209–289, s ≈ 0.18–0.23).
- Nexus observations (2,455/2,470 pairs; 15 GC fetch failures) unpacked to packages/data/build/gains. solve: 229/536 key pairs (282 scatter, 13 lever, 6 ratio, 6 bins), 202 keys, 41 groups; guard trips on 5 × 1054/F062 (one 16-key group, edges precise χ² 1–2 with s up to 1.15). Analysis: scratchpad/diag/analyse.{mts,log}. Collapse to F/D: 41→14 groups, no drift removed; validation corrected spread 0.0148 (raw 0.0276), pulls ×6 overdispersed. F062 WFI16/WFI18 direct pairs all scatter-rejected (1083 s 0.918, χ² 9.5). Table not written.
- Owner ruling 3: overdispersion from 10-fold CV, per-group misfit fallback, program stays in key · opus · →2b33c75 (757 tests). Final solve: k 6.10 (144 held-out pulls), held-out corrected median 0.9978, spread 0.0178; 186 keys with a gain, 16 fallen back (1054/F062, "model misfit: likely colour term"). Table b99f529ab9fc committed; suite 214/757 with the real table; bundle ships no table.
