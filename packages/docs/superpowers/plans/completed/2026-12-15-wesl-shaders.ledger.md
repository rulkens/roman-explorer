# SDD ledger — 2026-12-15-wesl-shaders
Plan: packages/docs/superpowers/plans/2026-12-15-wesl-shaders.md · branch refactor/wesl-shaders · base 9e6fbc5 (plan 06f483f)
Parallelism: 1 plan, serial dispatches. Extra gate: gpu-check (all, numbers identical) + seam-check (all modes) per task — owner.
Dev server: worktree vite on :5291 (strictPort), API :8787 (owner's, untouched).
Ruling: layout, probes/, lib/constants.wesl under TS names, 7 display-code rows — owner, 2026-12-15 — n/a.
## Dispatches
- T0 baseline: gpu 77 lines all PASS, seam 748/748 PASS (cold 10.5 min). Repeat on unchanged code identical after normalising wait times + offsets key order (gate script updated). public/data/coverage.moc.json copied from main checkout (gitignored; seam-check needs it).
- T1 5a62c99: controller review (review: yes) — faithful port; configureVitest dropped per plan; root test script gains --configLoader runner (deviation, fine). OK.
- D1 T1–T3 · opus · 408818a→efdfb1c · done · 65 tool uses. T1/T2 gpu+seam identical. Deviations: root test --configLoader runner; WeslStaticPluginOptions type file; label params on fullscreenPass/gpuBuffer/clearedTexture. Vite needed a restart for the new shared export.
- D2 T4–T5 · opus · efdfb1c→6f559ff · done · 43 tool uses. t4/t5 gpu+seam identical. Deviation: lib/projection + lib/sampling moved in T4 (folder limit); T5 keeps one module per pipeline.
- T5 review (fresh, opus): approve; 4 comment-level findings carried into T6.
- D3 T6 · opus · 6f559ff→dd768d8 · done · 60 tool uses. t6 gpu+seam identical; typo check logs [mix/compositeFragment] compile error. Extras: PackedDisplay stale '32 B'→48; private fullscreenVertex helper. Debt: shaderCompileLogger header mentions concatenated modules.
- T6 review (fresh, opus): approve; 3 comment fixes (logger header, PROBE_WORKGROUP comment direction, wesl.toml ?raw wording) → D4 pre-commit; module-dedup nit skipped (no regression, speculative).
- T8 0354ffc: controller review (review: yes) — no local or parameter shadows any module binding (scripted check); diff is renames only.
- D4 prelim+T7–T9 · opus · dd768d8→9e6aaff · done. t8 gpu+seam identical. Deviations: hoisted 'ungained' in accumulate/fragment, curveY/curveM locals in finish (line length); convention tests use walkFiles.
- Deletion audit (opus, legacy): ~-110 found. Safe-now applying: F (plugin takes a path), G (restatement test), I (dead lib skip), J (redundant project=null). Kept as owner-requested: B (vitest registration). Needs-ruling to owner: A (8 TS exports read only by parity → shader-owned), C, D, E, H, K, L. Report: deletion-audit-branch.md.
- safe-now fcc38a4 · sonnet · done. audit gate identical. HMR: lib/pixel.wesl edit → full page reload, no console errors.
- Rebased on origin/main 96ac855 (2 conflicts in gpuCheck harness: labels × CHECK_OPACITY, kept both). Final gate: typecheck, 705 tests, build, prettier, gpu+seam identical to baseline.
- Final review: covered by fresh T5/T6 reviews, controller T1/T8 reviews and the opus deletion audit (no separate whole-branch review).
- Diff (vs origin/main): src 86 files changed, 1322 insertions(+), 888 deletions(-); tests 6 files changed, 321 insertions(+), 2 deletions(-); docs 3 files changed, 482 insertions(+).
