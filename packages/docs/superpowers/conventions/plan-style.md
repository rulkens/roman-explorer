# Plan style

> **Audience.** You're writing an implementation plan under `packages/docs/superpowers/plans/`
> via the `superpowers:writing-plans` skill (or a subagent dispatched to do so).
>
> **Status.** Project addendum (carried over from skymap) to the upstream `writing-plans` skill.
> Where this doc and the upstream skill disagree, **this doc wins** — the upstream
> "complete code in every step" default produces bloated plans that rot the
> moment the surrounding code shifts.

## TL;DR

**Contract code yes, implementation code no.**

A plan is a strategy + task list. The implementer reads the current code, the
spec, and the test names — and writes the body themselves. Code in the plan
exists to _pin a contract the implementer must hit_, not to demonstrate the
implementation.

## Precondition: the spec must have a "Ground preparation" section

Do not author a plan against a spec that lacks a **Ground preparation** section —
either filled in (the ideal-shape sketch, growth/bolt-on verdicts, and prep-refactor
list) or explicitly "none needed — because X". That section is produced by the
`refactor-ground` skill, run between brainstorming and spec-writing, and it is what
guarantees the plan is written against an architecture that can _grow_ the feature
instead of bolting it on. If the section is missing, stop and run `/refactor-ground`
first; the spec may need to change shape.

## What earns its place in a plan

These four kinds of code are the contract. Include them, exactly.

1. **Type signatures and interface shapes** of new public APIs.
   The implementer must match them; vague prose ("add a method that returns
   the entry") loses information.
2. **Test names and assertions.**
   The test names _are_ the acceptance criteria. "Write a test for X" without
   showing the assertion lets the implementer ship something that passes the
   wrong test.
3. **Field and offset tables** for file formats and wire shapes (the
   `skycells.json` schema, any binary layout). Prose can't disambiguate "the
   exposure time is the third field"; the table can.
4. **Tiny before / after sketches** when the prose alone can't make the
   intended diff obvious. Keep these to a few lines each.
5. **The incumbent's new name, in any task that adds a sibling variant.** A
   second source, panel, handle or producer beside an existing one
   renames the first to its marked name in the same task: `fooMast` +
   `fooLocal`, never `foo` + `fooLocal`. The task names both and lists the
   incumbent's files under `Files:`. Only symbols naming the contract both
   variants share (the module, its type) keep the unmarked name. An unmarked
   incumbent reads as "the real one", and an implementer told only the
   newcomer's name will leave it.

## Every task carries `Files:` and, when it earns it, `review: yes`

`**Files:**` lists every file the task creates or modifies — the controller
groups tasks into dispatches by cognitive locality, and that grouping reads the
file sets.

`**review: yes**` marks a task whose bug class CI cannot see, and buys it one
mid-branch review (see [`sdd-execution.md`](sdd-execution.md)). Tag it when the
task touches any of:

- Redux state and sagas;
- coordinate maths (sky projections, corner and `s_region` handling);
- file formats, parsers and the index builder;
- any file a landmine memory names.

Tagging happens at authoring time, so the controller never decides it ad hoc.

## A task is self-contained

An implementer must be able to work a task from the task alone — contract code,
`Files:`, the test (if it earns one), and done criteria. Never write a task that
says "see the spec for the rules": carry the values the implementer needs into
the task. The spec is the _reviewer's_ document — it is what a review checks
fidelity against — and every implementer read of it is a read the task should
have made unnecessary.

## Tests: only what can fail

A plan writes a test only for a behaviour that can fail on a real bug the
compiler and the existing suite would miss — [`testing.md`](testing.md)'s
criterion, which here **overrides the upstream skill's "failing test per step"
default**. Type sweeps, routing changes, deletions and constant plumbing get no
new test; say so in the task rather than inventing one.

Deleting a test that cannot fail is a valid task deliverable.

No numeric budget applies to plan length or test count — a word budget on a plan
cuts its test content and its quality with it. Verbosity is judged by the bans
below, not by a line count.

## What doesn't

These produce plan bloat and rot. Cut them.

- **Full function bodies.** The implementer writes the body from the test,
  not from a snippet that will drift between plan-write and plan-execute.
- **Copy-pasted existing code.** Cite the file and symbol instead —
  the file is the source of truth and won't go stale.
- **Hypothetical worked examples.** "Here's roughly what Task 3's
  implementation might look like" is implementation, not contract.
- **Boilerplate scaffolding** (commit-message templates, test-file skeletons
  the framework already generates, import lines).

## Definition of Done

Every plan ends with a `## Definition of Done` checklist, authored at
plan-writing time from the spec's success criteria — not backfilled once
execution wraps.

Feature-specific only:

- **Deliverable inventory** — the public artifacts that must exist (new
  files, exported symbols, UI surfaces).
- **Named observable behaviours** for the manual smoke pass — concrete and
  checkable, e.g. "hover preview, select ring, focus tween, Esc clear," not
  "works correctly."
- **The deferral boundary** — what is explicitly out of scope, so a reviewer
  doesn't chase it.

**Prohibited:** restating the standing gates — `npm run typecheck`, `npm run
build`, TODO scans. `/feature-done` runs those against every plan
regardless; a DoD line that mirrors the audit is noise, not a checklist.

If you cannot write the DoD, the spec lacks success criteria. Stop and fix
the spec — don't invent criteria at plan time.

`/feature-done` audits this section at completion time; see
`.claude/skills/feature-done/skill.md`.

## Cite, don't paste

When a task touches existing code, reference it by file path and line range,
not by pasted excerpt. `buildIndex.ts` and the symbol name are unambiguous, survive
refactors that move the code, and force the implementer to read current
state instead of trusting a stale snippet.

The only exception: when a tiny before/after diff is genuinely clarifying
(category 4 above), paste _just_ the changing lines, never the whole function.

## Refactor vs green-field

Plans for **refactors** can be very terse — the existing code carries most
of the context, the spec carries the rationale, the plan just points at
what changes: many tasks, almost no code.

Plans for **green-field features** legitimately need more contract surface,
because there's nothing to point at yet. The new module's public type, the
new test names, the new file-format fields — all of those go in the plan.
But still no implementation bodies.

## Tiny example

**Bloated (don't):**

```markdown
### Task 4: Add `getFilterExposure(skycell, filter)` helper

- [ ] Write the failing test

\`\`\`ts
test('getFilterExposure returns the exposure of the filter', () => {
expect(getFilterExposure(SKYCELL_FIXTURE, 'F158')).toBe(1020);
});
\`\`\`

- [ ] Write minimal implementation

\`\`\`ts
export function getFilterExposure(skycell: Skycell, filter: string): number {
const entry = skycell.filters.find((f) => f.filter === filter);
if (!entry) throw new Error(...);
return entry.exposureTime;
}
\`\`\`
```

**Terse (do):**

```markdown
### Task 4: Add `getFilterExposure(skycell, filter)` helper

**Files:** `packages/explorer/src/data/getFilterExposure.ts` (create), `packages/explorer/tests/data/getFilterExposure.test.ts` (create)

**Signature:** `getFilterExposure(skycell: Skycell, filter: string): number`
**Behaviour:** returns `exposureTime` for the skycell's entry of that filter; throws if it has none.

- [ ] Add the test `getFilterExposure returns the exposure of the filter` asserting F158 → 1020.
- [ ] Add the test `getFilterExposure throws for a filter the skycell lacks` asserting the throw.
- [ ] Implement against the existing lookup pattern (see `getFilterEntry` in
      `skycell.ts` for the shape).
- [ ] The targeted test run → both new tests pass.
- [ ] Commit.
```

Same contract, one third the bytes, won't rot when `Skycell`'s
internal shape changes.

## Why this differs from the upstream skill

The upstream `writing-plans` skill targets a generic engineer "with zero
context for our codebase and questionable taste." Our implementer is
usually a fresh subagent dispatched mid-session — they have the full repo,
the spec, and the conventions docs available, and the plan's job is to
_direct attention_, not _substitute for reading_. Pre-pasted code defeats
that: the subagent copies the snippet instead of reading the current file,
and inherits whatever staleness the plan-author baked in.

The upstream rule "complete code in every step" was right for its
audience. For subagents here it's the wrong default.
