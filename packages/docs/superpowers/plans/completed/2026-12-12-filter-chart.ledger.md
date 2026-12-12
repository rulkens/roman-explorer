# SDD ledger — plan: packages/docs/superpowers/plans/2026-12-12-filter-chart.md

Spec: packages/docs/superpowers/specs/2026-12-12-filter-chart-design.md (reachable).
Pre-plan questions (sdd-execution): parallelism = this plan alone in this worktree (float-tiles runs elsewhere); extra gate = none beyond typecheck/test/build/format:check (controller brief).
Dev server for this worktree: [::1]:5181 (controller-started). Main checkout's :5173 untouched. API :8787 shared.

## Pre-flight scan
| Pair / task | Produces → consumes | Finding |
| --- | --- | --- |
| T1 → T6/T7 | coverageLabel → FilterChart labels | ok; CoverageLine deleted T9 |
| T2 → T8 | spreadRgb → rgbAfterToggle | ok; T8 test values hand-checked (F213 add, F129 remove, null, F062 add) |
| T3 → T8 | toggleMember → rgbAfterToggle | ok |
| T4 → T6/T7 | IMAGING_FILTERS, filterHitSpans, FILTER_CHART_GEOMETRY → layout + hit boxes | ok; midpoints 0.964 / 1.70925 and F106 ≈29.9 px hand-checked |
| T5 → T6/T7/T9 | FilterColor, chromaticColors, cssRgb → chart props, container | ok |
| T6 ↔ T7 | same files (FilterChart, FilterBand) | sequential, ok |
| T8 → T9 | selectedFromRgb, rgbAfterToggle → container | ok |
| T6 self | bandPath(box: {left,right,top,bottom}, …) | CONFLICT: inline object type fails tests/conventions/noInlineTypes |
| T9 self | tokens.css --color-channel-* | only ChannelPicker.module.css reads them: ok to drop |
| T10 self | shot URL :5173 | conflicts with controller brief (5173 is main checkout) |
| Spec vs T8/T9 | spec state "none selected (hint)" | unreachable under the bridge (removing last filter is a no-op) |
| Folder sizes | utils/selection 10 → 12 | at MAX_FOLDER_ENTRIES (12), passes |
| T1–T5, T7, T8 self | tests vs code | consistent |

Ruling: bandPath's box param gets a named type `@types/filters/PlotBox.ts` — noInlineTypes forbids the inline literal — cost if wrong: one renamed type.
Ruling: all screenshots use --url 'http://[::1]:5181' — controller brief forbids the main checkout's 5173 — none.
Ruling: "none selected" state deferred to float-tiles — the bridge cannot reach it (plan: removing last filter does nothing) — a spec state unbuilt until the slice change.
Ruling: per-task implementer + per-task review (caller's explicit instruction) instead of sdd-execution's grouped dispatches + end-only review — caller's brief is the higher authority — extra review cost on trivial prep tasks.
Ruling: models — implementers Sonnet (T8, T9 tagged review: yes → Opus), task reviewers Sonnet, final whole-branch review Opus — sdd-execution Models section; never Haiku for multi-step — cost if wrong: turns.

## Dispatches
- T1: dispatched sonnet, BASE 4a98e80
- T1: sonnet impl, 4a98e80→f5521ac, DONE, 5 tool uses
- T1: review sonnet, Approved, 0 findings. Task 1: complete (commits 4a98e80..f5521ac, review clean)
- T2: sonnet impl, f5521ac→4b360d3, DONE
- T2: review sonnet, Approved. Task 2: complete (commits f5521ac..4b360d3, review clean)
- T3: sonnet impl, 4b360d3→f505d08, DONE
- T3: review sonnet, Approved (1 minor: selectionAfterClick doc says areaNames — correct in context, left). Task 3: complete (commits 4b360d3..f505d08, review clean)
Ruling: Task 4's FilterChartGeometry/FILTER_CHART_GEOMETRY carry only the contract fields (width, minUm, maxUm, ticksUm, minTargetPx); Task 6 adds row heights, slope inset and corner radius to both — those values are layout decisions Task 6 makes — cost if wrong: one type edit in Task 6.
- T4: sonnet impl, f505d08→ae95e52, DONE
- T4: review sonnet, Approved, 2 minor. Fixed inline by controller (<50 lines, sdd-execution): id-sort test now covers all eight (F146 centre 1.4635 sorts between F129/F158), amended into the task commit → 997c32d. Minor 2 (owner() half-open at 2.35, unprobed) left.
Task 4: complete (commits f505d08..997c32d, review clean)
- T5: sonnet impl, 997c32d→36ba11f, DONE
Ruling: T5 review runs concurrently with T6 implementation — reviewer is read-only on a static diff and T6 touches none of T5's files — a T5 fix lands as its own small commit after T6.
Ruling: T6 implementer on Opus (not the Sonnet default) — layout of rows/labels/targets is design judgment, a wrong layout costs fix rounds — cost: one Opus dispatch.
- T6: opus impl dispatched, BASE 36ba11f
- T5: review sonnet, Approved, 3 minor (lit table per call, private helper, no n=4 test) — none fixed. Task 5: complete (commits 997c32d..36ba11f, review clean)
- T6: opus impl, 36ba11f→8ff019f, DONE_WITH_CONCERNS, 45 tool uses. Controller viewed t6-five-0-card.png: layout reads well.
Ruling: keep `--filter-chart-font-size` (chart text falls back to --font-size-sm; HoverCard sets --font-size-md) — card content is 226 px so 10 px text would render 8.43 px, under the 8.5 floor; a custom property is the component's styling API, not a reach-in — cost if wrong: one CSS knob to remove.
Ruling: keep utils/filters/chartBaseline.ts — the baseline sum is needed by layout and chart; one home beats two copies — cost: one extra file.
Ruling: svg overflow: visible for the 0.5 tick label (stays inside panel padding) — accepted.
Note: worktree lacked packages/explorer/public/data/coverage.moc.json (gitignored); T6 implementer copied it from the main checkout (read-only copy, not committed).
- T6: review sonnet, Approved, 6 minor. Task 6: complete (commits 36ba11f..8ff019f, review clean)
Parked (T6 minors): bandPath no guard for very short bands; Math.max of empty narrow set; empty-coverage aria-label "Filters:" (unreachable). Handed to T7 (same files): raw `stroke-width: 1`, "2.0 µm" tick centred as a whole string.
- T7: sonnet impl dispatched, BASE 8ff019f
- T7: sonnet impl, 8ff019f→67e6e1b, DONE_WITH_CONCERNS (interactive look unverifiable until T9; raw stroke-width 1/2 with comments, no token exists)
Ruling: T7 review runs concurrently with T8 implementation — disjoint files (FilterChart/* vs utils/color/*) — a T7 fix lands as its own commit after T8.
OWNER RULING (2026-12-12, via coordinator): every band has its own colour as in Roman's effective-area plot (solid stroke in the colour, translucent fill of it). F062 #5aa0f0, F087 #44ee44, F106 #eeee22, F129 #ff8010, F158 #ff3a10, F184 #c040f0, F213 #ff1a1a, F146 #7f8c8d (dashed, light grey fill). Hover card: lit = own colour, missing = dim outline. Panel: unselected lit = faint own-colour fill; selected = stronger fill + check-mark chip carrying the chromaticColors mix hue (chromaticColors stays canonical). Labels in band colour, contrast-checked per ui-ux.md. Overrides spec "unselected lit bands are neutral".
Ruling: implement the owner ruling as its own task "7b" (one commit, after T7's review round and T8) plus a docs commit amending the spec's Colour paragraph — same files as T6/T7, so it waits for the T7 review to settle — cost: one extra dispatch. Colours live as tokens --color-filter-<id> in packages/shared/src/styles/tokens.css (the chart already styles via tokens; the table stays data-only).
- T7: review sonnet, Approved, 5 minor. Task 7: complete (commits 8ff019f..67e6e1b, review clean). Minors (hover beats selected stroke, F146 focus ring dashed, label contrast on filled bands, raw stroke-width 2, role/label spread) handed to T7b, which restyles the bands.
- T8: opus impl, 67e6e1b→4f766fe, DONE
- docs: spec Colour paragraph amended for the owner ruling → d67584b
- T7b: opus impl dispatched, BASE d67584b; T8 review sonnet dispatched concurrently
- T8: review sonnet, Approved, 2 minor (re-sort uncommented — the F213 test fails without it, so it is guarded; no extra absent-filter case). Task 8: complete (commits 67e6e1b..4f766fe, review clean)
OWNER RULING follow-up (same ruling): colours subtle — keep the plot's hue order, muted/desaturated lines, low-opacity fills, nothing neon; selected may step up but restrained; labels muted yet meeting ui-ux.md contrast. Relayed to the T7b implementer mid-task; spec paragraph to gain a 'muted for the dark UI' clause.
- T7b: opus impl, d67584b→f8ad833, DONE_WITH_CONCERNS, 31 tool uses (chip filled with raw mix colour reads neon; F146 chip floats mid-row)
- docs: spec muted-colour clause → 0609380
Ruling: accept the check-mark chip on the band (BandLayout.check point) instead of in the label row — placing it in the label needs runtime text measuring; ✓ + aria-pressed stay, labels gain room — cost if wrong: chip moves, one layout field.
Ruling: accept new pure util prefersDarkInk (✓ ink picks dark/light per chip colour for contrast) — needed for legibility on white..saturated chips — cost: one small util + test.
- T9: opus impl dispatched (BASE 0609380); T7b review sonnet concurrent
- T7b: review sonnet, Approved, 7 minor. Task 7b: complete (commits d67584b..f8ad833, review clean)
Ruling: chip keeps the raw chromaticColors mix colour (saturated) — it is the true mix output, owner said the chip "carries the mix hue"; small area — cost if wrong: one color-mix softening in FilterBand.module.css. FLAG FOR OWNER (reads neon beside the muted bands).
Parked (T7b minors → final fix wave candidates): .darkInk override relies on rule order (use --chip-ink var); no test that chips sit inside bands (F062 shortest, r=6); luminance helper private in prefersDarkInk.
- T9: opus impl, 0609380→538569c, DONE_WITH_CONCERNS, 21 tool uses. npm test 87 files/219 tests, typecheck clean. Browser: default F106/F129/F158 blue/green/red; +F213 → F213 red, F158 green, F106 blue; no console/HTTP errors. Controller viewed t9-after-panel.png: correct.
Ruling: the double mosaic start per toggle (one aborted preview request) is the plan's known, accepted cost (Review focus: channelChosen ×3, last wins) — fixing needs a store change, which belongs to float-tiles — cost: one wasted request per toggle until then.
Ruling: MosaicStatus failedText "pick a filter again to retry" gets reworded in the final fix wave (copy now means toggling a band) — outside T9's files — cost: one string.
- T10: sonnet impl dispatched (BASE 538569c), T9 review sonnet concurrent
- T9: review sonnet, Approved, 3 minor (double start — ruled; failedText — T10 rewords; inline ['r','g','b'] — fine). Task 9: complete (commits 0609380..538569c, review clean)
- T10: sonnet impl, 538569c→1692415 (copy fix: failedText "toggle a filter to retry"), DONE. All self-checks pass: tab order F146→F213, Enter/Space toggle, Escape clears, 400 px widths ≥ 24 (F106 30, F087 31), no overflow. Shots scratchpad/shots/t10-*.png.
Task 10: complete (commits 538569c..1692415; screenshots reviewed by controller)
Controller finding (t10-400x800-box-ngc.png): F146's dashed vertical edges run up through the label rows and cross "F106·182" / "F213·182" labels → final fix wave: give chart labels a halo (paint-order stroke in the panel surface colour) so lines pass behind text.
Parked (T10 minors): panel max-height 40vh at 400 px hides opacity below fold (pre-existing); reserved status row gap (pre-existing); "remove one thing" candidate = tick row, left as owner call.
- Final review: opus dispatched over 4a98e80..1692415
OWNER RULING 2 (2026-12-12, via coordinator; supersedes the chip/check part of ruling 1): no check marks, no mix-hue chips. A band wears its muted plot colour ONLY when its filter is in the mix (used in the output image); lit-but-unused bands are grey (fill + line); missing = dim outline. Same in the hover card (colour = the cell's filters in the current mix; its container passes the current mix). Non-colour cue: aria-pressed on panel targets + grey vs colour differ in lightness (contrast per ui-ux.md). Investigate the "1 skycell could not be coloured" line in t10-400x800-panel-two.png (real failure vs artifact; pre-existing on main → report, not fix; real bug here → failing test first).
Ruling: ruling 2 + the label halo + final-review findings go into ONE fix wave (opus, after the final review returns), then one scoped re-review — the final review already in flight judged pre-ruling code, so chip/check findings from it are moot — cost: the final review partly reviewed code that is about to change.
Ruling: the "could not be coloured" investigation runs now as a separate read-only agent (browser + code reading, no edits) so its result can join the fix wave — cost: one extra agent.
- Final review (opus): ready after one fix pass. Important: (1) task-7-report.md tracked → fixed inline by controller: git rm --cached + .superpowers/ in .gitignore (d36b465); (2) label halo. Minors: font-size declared 3×, darkInk rule order (moot after ruling 2), double announce (aria-hidden label/chip), retry copy misleading, lit→covered rename, stale DoD/States docs (fixed in docs commit 4f5cbc3).
Ruling: .superpowers/ added to .gitignore — the SDD workspace is meant to be git-ignored and was not in this repo; one leak already happened — cost: one line in .gitignore.
Ruling: after ruling 2 the chart's selected prop becomes string[] (filter ids in the mix); delete cssRgb, prefersDarkInk, DARK_INK constant, BandLayout.check, chip CSS and their tests (chip-only, no caller left); keep chromaticColors + FilterColor (spec: the mix function the GPU will use; owner said it stays canonical) — cost if wrong: chromaticColors is uncalled in this branch until float-tiles uses it. FLAG FOR OWNER.
Ruling: hover card's mix = selectedFromRgb(resolveRgb(coverageByFilter([cell]), override)) — "the mix this cell is coloured with" from the person's current picks, computed in HoverCardContainer — cost if wrong: inside a selected area whose resolved mix differs from the cell's own, the card can colour a channel the area mix substitutes.
- Fix wave: opus dispatched (BASE d36b465) with fix-wave-brief.md (ruling 2 + review B items). Investigation agent (sonnet, read-only) on "could not be coloured"; first dispatch was denied by the permission classifier (it allowed loading the main checkout's :5173) — re-dispatched without :5173.
OWNER RULINGS 3 (2026-12-12, via coordinator) — new scope after the fix wave: A. clicking a lit panel band opens a popover listbox for THAT filter's image colour: "Auto" (chromaticColors spread hue, default), "Off" (remove from mix), small hue palette; band stays in its plot colour, chosen image colour shows in the trigger/legend; keyboard Enter/Space opens, arrows, Escape closes + returns focus. B. store: mix slice (filters in mix + optional per-filter Vec3 override, absent = auto) replaces the R/G/B override; delete the bridge and whatever of RgbOverride/channelChosen/resolveRgb/defaultRgb/spreadRgb dies; default mix = today's three; no 3-filter cap; empty mix allowed (hint, no mosaic). C. PlannedTile carries N layers {coadd: CoaddRef, colour: Vec3}; CPU compose = white-balanced weighted sum of grey previews, replacing composeChannels; interim, minimal. D. first, cherry-pick float-tiles prep 290d743, 1272406, 0c48fe3 (own commits), resolve conflicts, delete selectResolvedRgb if dead. Process: Tasks 11–14 appended to the plan, same SDD loop, rerun final review.
Ruling: task order 11 = D (cherry-picks), 12 = B (mix slice), 13 = C (N-layer compose), 14 = A (dropdown) — D must come first (owner), A needs B's per-filter override, B and C meet at the plan's input — cost if wrong: re-ordering in the plan.
Ruling: plan Tasks 11–14 drafted by an Opus plan-writer agent (top tier per sdd-execution), controller reviews before execution — cost: one Opus dispatch.
Investigation result ("1 skycell could not be coloured", t10-400x800-panel-two): real upstream data gap, not branch-specific, not an artifact. Skycell 248p46x38y37 (program 1022): F158 and F184 _preview.png both 404 on S3 (curl -I confirms); tileWorkerSaga counts the thrown buildTile as failed (abort not set). Mosaic pipeline untouched by this branch → pre-existing behaviour on main. Not fixed. Open: does the index claim those filters exist? If so index and S3 disagree (data follow-up).
- Fix wave: opus, d36b465→90db575 (638bc50 ruling 2, 90db575 review cleanup), DONE_WITH_CONCERNS (F146-in-mix grey vs grey; halo dark over bright mosaic; missing labels 3.10:1 pre-existing). npm test 214, typecheck clean. Controller viewed t11-crop-400-box-ngc: halo works, in-mix coloured, others grey.
- Fix-wave re-review (sonnet): all A1–A5, B1–B5 ADDRESSED, no new breakage. Phase 1 (Tasks 1–10 + rulings 1–2) closed at 90db575. chromaticColors uncalled until Task 13 (now uses it for auto layer colours).
Parked (fix wave): F146 in the mix wears a grey token → in/out hard to tell (lightness + aria-pressed only) — owner may want a non-grey F146 colour; halo reads as dark outline over bright mosaic; missing-band labels 3.10:1 (pre-existing, decorative-ish).
- Plan Tasks 11–14 written (opus plan-writer), committed 091773d. Controller hand-checked the composeLayers and mixColors/defaultMix test values.
Ruling: accept the writer's order 11 (cherry-picks) → 12 (mosaic N layers) → 13 (store mix) → 14 (menu), deviating from the owner's D→B→C→A — mosaic first needs no throwaway mix→RGB adapter (feeds from the existing bridge, Task 13 deletes it) — cost if wrong: none visible to the owner; both orders end in the same code.
Ruling: the mix lives in the existing color slice (ColorState { mix: MixLayer[] | null; opacity }) rather than a new "mix" slice — after the override goes, the color slice IS the mix + opacity; a second slice would split one concern — cost if wrong: a slice rename. FLAG FOR OWNER.
Ruling (writer's, accepted): mix null = each area shows its default (F106/F129/F158 or shortest/middle/longest); a picked mix keeps per area only filters the area has, never falls back to default; auto hues spread over all mix filters; a band outside the mix opens the same menu showing "Off"; six-hue palette; legend row "Image colours"; cssRgb restored in Task 14; layer field named color (matches FilterColor.color).
- T11: opus impl dispatched, BASE 091773d
- T11: opus impl, 091773d→faba7fc (7584a89, 8637140, faba7fc; one predicted conflict in AreaPanelContainer), DONE, 216 tests
- T11: review sonnet, Approved (picks identical to originals except the conflict file). Task 11: complete (commits 091773d..faba7fc, review clean)
- T12: opus impl dispatched, BASE faba7fc
- T12: opus impl, faba7fc→f2952a9 (2c3ed13 prep: PreviewCacheEntry → @types/cache for the 12-entry folder cap; f2952a9 N layers), DONE_WITH_CONCERNS, 219 tests. Default mix unchanged (mean Δ 0.6/channel).
Ruling: the "F106 band yellow while the mosaic draws it blue" concern is by design (owner ruling 2: a band wears its plot colour; the image colour shows in Task 14's legend/menu) — not a defect.
- T12: review sonnet, Approved + 1 Important (no test pins the all-layers denominator; a per-pixel mutant passes) → controller added the test inline (<50 lines): cyan no-data + yellow 100 → [100,50,0,255], commit 434eb85. Minors: interim currentPlanSaga comment (Task 13 deletes), layers[0] on empty (guarded by planMosaic).
Task 12: complete (commits faba7fc..434eb85, review clean after inline fix)
- T13: opus impl dispatched, BASE 434eb85
- T13: opus impl, 434eb85→0600a0e, DONE_WITH_CONCERNS, 223 tests. Browser: default = T12, 4-filter re-hue, empty hint clears mosaic, 8 filters, area change keeps F158+F213, hover marks mix bands.
Parked (T13): .claude/rules/store-layout.md:9 still uses channelChosen as its example — agent-rules file, left for the owner (suggest mixChanged). LMC 8-filter field: program 1008 f129/f158 previews 404 on S3 (upstream data, same class as the 248p46x38y37 gap).
- T13: review sonnet, Approved, 4 minor (store-layout.md example; memo deps incl. hasColour — correct; hover mix fresh array — harmless; auto hues spread over the area's shown mix — documented). Task 13: complete (commits 434eb85..0600a0e, review clean). Controller viewed t13-ngc-f213.png: 4-filter mosaic + coloured/grey bands correct.
- T14: opus impl dispatched, BASE 0600a0e
- T14: opus impl, 0600a0e→ff03573 (b20c886 prep: cssComposes test knows `position` has no longhands; ff03573 menu + legend), DONE_WITH_CONCERNS, 224 tests, 56 tool uses. Controller viewed t14-1728-panel-open-f213 and t14-400-open-f158: menu open, legend, bands coloured/grey, fits 400.
Ruling: accept menu anchoring to the chart <svg> (per-chart anchor, band edges as fractions, custom @position-try) instead of the brief's per-band anchor — Chromium cannot anchor a popover to content inside foreignObject — cost if wrong: Firefox/Safari without anchor positioning open the menu at the default popover spot (untested).
Ruling: accept samePick util, FILTER_COLOUR_PICKS constants, MIX_EMPTY_HINT reworded, Escape stopPropagation in the menu (else the window Escape cleared the selection).
- T14: review sonnet, Approved, 6 minor (onBlur closes when relatedTarget null; at=-1 guard; Space-as-pick unverified; 8×8 popovers; filterColourPickName logic in constants file; anchor positioning Chromium-only). Task 14: complete (commits 0600a0e..ff03573, review clean). Minors → final review triage.
- Final review 2: opus dispatched over 4a98e80..ff03573
- Checks at ff03573: typecheck 0, npm test 90 files / 226 tests, format:check clean, build OK.
- Final review 2 (opus): no Critical/Important; ready after a small fix wave. Must-fix: (1) menu padding click closes it (root tabIndex -1 + at=-1 handling); (2) store-layout.md example channelChosen; (3) spec stale lines (Ground prep bridge, PREFERRED_RGB, Goals hover availability-only); (4) plan File map/DoD missing shipped files. Optional: (5) filterColourPickName logic in a constants file → utils + MIX_PALETTE to color.constants, drop cssRgb fallback; (6) preview cache limit vs large mixes → Deferred note.
Ruling: fix wave 2 covers 1, 3, 4, 5, 6 (+ one headless Space-as-pick check) in one sonnet dispatch; item 2 (.claude/rules/store-layout.md) is NOT edited — agent-rules file, owner's OK needed — FLAG FOR OWNER (one-word change channelChosen → mixChanged).
- Fix wave 2: sonnet, ff03573→3b59211 (b719277 code, 3b59211 docs), DONE; 228 tests; Space-pick and padding-click checks pass headless.
- Fix wave 2 re-review (sonnet): items 1, 3, 5, 6 ADDRESSED; item 4 partial (File map missed modified files) + stale Review focus bridge items → controller fixed inline (docs only) cd7070b. No second fix wave.
- Final checks at 3b59211 (code unchanged since): typecheck 0, npm test 91 files / 228 tests, format:check clean, build OK.
- Dev server :5181 stopped. Workspace kept (landing/archive is the owner's step per sdd-execution). Final hover shot: shots/final-hover-0-card.png. Branch HEAD cd7070b, 30 commits on 4a98e80, not pushed.
