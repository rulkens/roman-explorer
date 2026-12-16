# Roman Explorer — Claude onboarding

Quick orientation for an AI agent picking up work here; it points at the deeper docs.

## Why this exists

Roman Explorer puts NASA's public Roman Space Telescope data in anyone's hands: a site
where a curious visitor can see what Roman has observed and look at it in colour. It is
the sister project of skymap (the 3D galaxy renderer; conventions here come from it).
Every change is held to three tests:

- **Can we keep building on it?** Leave each file clearer than you found it, and finish
  what you start: no half-renames, no old and new code left standing side by side.
- **Could a new developer pick it up cold?** If the why isn't in the code, the docs or an
  ADR, the work isn't done.
- **Would a user come back?** A bug a user sees costs more than a feature that ships late.

When you pass quality debt (a stale branch, dead code, an unclear name), say so and offer
to fix it. Don't build around it.

## What this is

A public explorer site for Roman data. v0 is a whole-sky overview of Roman coverage
(Aladin Lite) with box selection and quick-colour previews. Stack: Vite + TypeScript +
React + Redux Toolkit + redux-saga (RTK and saga are not installed yet). npm workspaces:
`packages/explorer` (the app), `packages/data` (MAST crawl, index builder),
`packages/docs` (specs, plans, conventions, grill sessions).

## Where to look

- Product rulings: [`packages/docs/grill-sessions/product-direction-2026-12-12.md`](packages/docs/grill-sessions/product-direction-2026-12-12.md).
- Current design: [`packages/docs/superpowers/specs/completed/2026-12-12-sky-overview-v0-design.md`](packages/docs/superpowers/specs/completed/2026-12-12-sky-overview-v0-design.md).
- Conventions: [`packages/docs/superpowers/conventions/`](packages/docs/superpowers/conventions/). Plans go in `packages/docs/superpowers/plans/`, specs in `specs/`; shipped ones move to `*/completed/`.
- Raw crawl output sits in `packages/data/mast/` (gitignored); never commit it.

## Project conventions (these override defaults)

- **Comments explain _why_, within a budget**: landmines, units, derivations, cross-file contracts, never _what_; module header ≤ 10 lines, comment lines ≤ half the code lines. Overrides the default no-comments rule, see [`comments.md`](packages/docs/superpowers/conventions/comments.md).
- **`type` aliases, never `interface`**. **No barrels**: deep relative imports, no `index.ts` re-exports.
- **File shape** (one symbol per file, component and container rules, constants in `<thing>.constants.ts` / `.constants.py`): in `.claude/rules/`, loaded when you touch a matching file. Read the matching rule before planning new files. Logic that can be pure goes in `utils/`; sagas, adapters and containers only orchestrate ([`pure-helpers.md`](.claude/rules/pure-helpers.md)); `tests/conventions/` enforces file size (250 lines), folder size (12 entries), utils purity, one symbol per file, no inline types or styles, Vec/Mat over raw tuples, `*Saga` names, constants files and the store layout (actions, sagas and named selectors by slice, cross-slice ones in `store/@global/`).
- **Dev server stays running**: leave `npm run dev` up, don't kill it.
- **Substantial feature → a plan**, not inline code: `packages/docs/superpowers/plans/YYYY-MM-DD-<feature>.md` written per [`plan-style.md`](packages/docs/superpowers/conventions/plan-style.md) (contract code yes, implementation code no; overrides the `writing-plans` skill), executed subagent-driven under [`sdd-execution.md`](packages/docs/superpowers/conventions/sdd-execution.md). `/feature-done` gates the DoD and files plan + spec under `*/completed/`.
- **Refactor the ground before building**: spec-sized features run the `refactor-ground` skill after brainstorming and **before the spec is written**; the spec carries a "Ground preparation" section. Prep refactors are their own commits, first.
- **Test what can break**: "will it ever fail on a real bug nothing else catches?" — [`testing.md`](packages/docs/superpowers/conventions/testing.md). No test runner is installed yet.
- **Fix a bug** → reproduce it as a failing test first (once a runner exists).
- **State**: Intent in the Redux store, derived values in selectors, effects in sagas; no mirrors ([`intent.md`](packages/docs/superpowers/conventions/intent.md)).
- **Simplicity over ease**: un-braid concerns that could vary independently ([`simplicity.md`](packages/docs/superpowers/conventions/simplicity.md)). Run `entanglement-radar` over a diff **and over a spec/plan**; a section teaching an "asymmetry", "subtlety" or "special case" is a STOP-and-un-braid signal.
- **Code is liability**: smallest diff wins, deletion beats addition, speculative generality and extra knobs are review findings. `deletion-audit` runs after fix waves and at `/feature-done` ([`leanness.md`](packages/docs/superpowers/conventions/leanness.md)).
- **Shaders are WESL**: `.wesl` linked by `weslStaticPlugin` (`?static`), folder shape and names enforced by tests; invoke the [`wesl-shaders`](.claude/skills/wesl-shaders/SKILL.md) skill before editing one.
- **UI**: anything a person sees or operates follows [`ui-ux.md`](packages/docs/superpowers/conventions/ui-ux.md); read it FIRST.
- **Choices I must make**: with `mcp__claude-dash-ui__ask_user`, put all of them in ONE call (`options`, `recommended`, a `why` of ≤ 15 words) and end the turn with one line saying they're in the dash.
- **Process progress**: with `mcp__claude-dash-ui__session_progress`, call it when work moves between explore, design, plan, implement, verify, land and done (main session only; carry on if it fails).

## Reply shape

- **Be succinct: default to 1–3 short lines.** One callout per reply at most unless asked; no explaining your reasoning or calls unless asked. Fragments over full sentences.
- **Be concise.** Lead with the outcome, in as few words as carry it. No preamble, no recap of the request, no narration of steps, no closing summary. Say a thing once. Full detail only when I ask.
- Replies longer than ~15 lines open with a `> [!TLDR]` of at most 3 lines: the outcome, not the process.
- Mark what a reader scans for with GitHub alert blockquotes, one idea each. The `>` is required:
  `> [!DONE]` finished and verified · `> [!DECISION]` a choice made and why · `> [!QUESTION]` something needed from me ·
  `> [!RISK]` what could break · `> [!NEXT]` what happens next · `> [!WAITING]` blocked on an agent or CI ·
  `> [!BLOCKED]` can't continue.
- A callout is a headline on the marker line (≤ ~8 words, readable alone), then at most two sentences on `> ` lines.
  `> [!DONE]- …` starts it folded.
- `[!QUESTION]` is for a single free-text question: at most one per reply, as the last callout.

## Commands

```bash
npm install
npm run dev         # vite dev server (leave running)
npm run build       # tsc + vite build, all workspaces
npm run typecheck   # tsc, all workspaces
npm run update-cells   # fetch MAST's new Roman records into packages/data/mast/ (-- --full refetches all)
```

## Compact Instructions

When compacting, always preserve: current branch + HEAD + open PR; every in-flight background agent/task and its state; SDD workspace/ledger paths; open decisions and the immediate next actions. Where an SDD ledger exists (`.superpowers/sdd/<plan>/progress.md`), treat it as the authoritative resume map and keep only a pointer to it, not a re-summary of it.
