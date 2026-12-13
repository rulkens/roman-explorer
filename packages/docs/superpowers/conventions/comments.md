# Comments — didactic, and budgeted

> **Audience.** Anyone writing or reviewing roman-explorer code — directly, in a plan, or
> as a dispatched implementer. This is the counter-pressure to "explain why".
>
> **Status.** Conventions doc — the Do/Don't lines are prescriptions. Carried over
> from skymap, where an unbounded "explain why" rule produced more comment lines than
> code lines. No individual author overdid it; the rule did what it said at scale.

## The one question

Judge every comment by:

> **Does this record something a reader would otherwise rediscover the hard way —
> or is it retelling what the code already says?**

Comments are the only artifact in the repo that nothing verifies. A test that
drifts fails; a type that drifts fails to compile; a comment that drifts just
lies, quietly, until someone trusts it. That asymmetry is the reason to write
fewer and better, not more.

## The budget

- **Module header ≤ 10 lines.** Loosened from 5 on 2026-09-22: a type file's
  header is the whole of its documentation, and five lines could not say what
  the type is for and how a reader uses it.
- **Comment lines ≤ half the code lines in the file.** Type files are exempt: their
  doc comments are the documentation (see [Types](#types)).
- **No cross-file line-number citations.** Name the file and the symbol —
  `buildSkycell`, not `buildSkycell.ts:112-140`. Line numbers in another file rot
  on the next edit there, silently.

Not a lint gate — a default you should be able to justify departing from in a
sentence. Two kinds of file legitimately run over, and both should say so in
their header's first line: a byte-layout or wire-format contract (where the
layout table _is_ the source of truth shared with another file), and a piece of
maths unreadable without its derivation.

Past the budget, one of two things is true. Either the material is not
load-bearing — cut it. Or it is, but it belongs somewhere durable: link the spec
or plan instead of inlining a summary that will drift from it.

## Types

**Every exported type has a multi-line doc comment** directly above it (owner ruling,
2026-12-13): `/**` on its own line, then what the type _is_ and stands for, in domain
words, then one fact per line (a unit, a field's meaning, a landmine), then ` */`.
Two to four lines is typical. A component's exported `<Name>Props` counts.

```ts
/**
 * One square tile of float pixels (MJy/sr) from a level of a coadd's pyramid.
 * Its gutter overlaps the neighbouring chunks, so sampling across a chunk edge is seamless.
 * Gutter pixels past the core edge are NaN.
 */
export type LevelChunk = GutteredImage & { key: ChunkKey };
```

Read the code that builds and uses a type before describing it: a guessed unit is worse
than none. `tests/conventions/typeDocs.test.ts` enforces the shape, not the truth.

## Earns its place

**A landmine.** A fact that cost real time to discover and would cost it again.
Includes the special case of a choice that _looks_ wrong and would get "fixed"
back into a bug. Illustrative:

- `sharp` applies `.composite()` over the already-resized image regardless of
  call order, so the overlay ended up resized too.
- A cache scan uses a strict `<`, so it could evict an entry claimed earlier in
  the same pass and drive a refetch loop.

**A unit or a frame.** Degrees vs radians, RA hours vs degrees, CSS px vs image px, which
edge is north, sRGB vs linear. Wrong units are silent.

**A derivation.** The arithmetic behind a constant or a formula, so the next
person can re-derive rather than trust. Keep the maths; cut the prose around it.

**A cross-file contract.** "Must agree byte-for-byte with the index builder's output." "Row
0 of every preview is its north edge; the flip is reconciled client-side." Anything
where editing this file alone breaks something in another.

## Doesn't earn its place

- **Restating the code.** `// increment i` above `i++`. A field named
  `slot: number` documented as "the slot number".
- **Research surveys and option comparisons.** Genuinely valuable, wrong home —
  they belong in the spec or plan, which is version-controlled prose meant for
  exactly this. Link it.
- **History.** "This used to be 3000." "The first draft did X." "Found during
  D6." Comments describe the design as it stands now; the git log holds how it
  got here. A comment written as a diff is stale the moment the next change lands.
- **Echoes.** The same fact explained in three files. It has one home; the others
  point at it or say nothing.
- **Essays on a type.** A type needs what it is plus a few facts (see [Types](#types)),
  not a page.
- **Decorative banners.** A box-drawing divider carrying no information is
  formatting, not documentation.

## Migrating existing code

**Opportunistically, never as a sweep.** Bring a file under budget when you are
already editing it for another reason. A mass comment rewrite is an enormous
diff with no behaviour change, it cannot be meaningfully reviewed, and it
destroys `git blame` across the tree — the cost lands on every future
investigation, which is precisely the thing good comments are supposed to help.

The one exception is the [Types](#types) rule: it landed as a single sweep, so its
convention test could hold every type from then on.

## See also

- [`testing.md`](testing.md) — the same shape of counter-pressure, applied to the
  test suite, and the audit that motivated it.
- [`simplicity.md`](simplicity.md) — a comment that exists to teach handling of an
  accidental asymmetry is a signal to un-braid the code instead of documenting it.
