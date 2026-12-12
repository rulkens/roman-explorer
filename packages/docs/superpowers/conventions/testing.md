# Testing — what NOT to test

> **Audience.** Anyone writing or reviewing a test here — directly, in a plan
> (`superpowers:test-driven-development`), or as a dispatched implementer. This is
> the counter-pressure to "write tests".
>
> **Status.** Conventions doc — the Do/Don't lines are prescriptions. Carried over
> from skymap, whose suite grew past 4,100 tests by following "write tests" with
> **no counter-pressure**; an audit cut ~11% that failed on legitimate changes but
> almost never on real bugs. This doc is the guardrail that keeps them from
> regrowing. No test runner is installed here yet; this applies once one is.

## The one question

Judge every test by:

> **Will this ever fail on a real bug that no other test or compiler check
> catches — or does it mostly fail on legitimate changes?**

A test that only breaks when someone _deliberately_ edits the thing it mirrors is
not a safety net; it's a tollbooth on every future change. Tests and types are
guardrails, not the goal ([`simplicity.md`](simplicity.md)): a guardrail that
never stops a crash and only slows the car down is a wall in the wrong place.

## Anti-patterns — don't write these

### No runtime tests of type declarations

`tsc --noEmit` (`npm run typecheck`) already proves every type
fact. An `expectTypeOf` file, an "accepts a string literal" assignability check,
or a runtime assertion that a value has a field the type already guarantees is a
**compile-time fact restated at runtime** — it can only fail when the compiler
would already have failed louder and earlier.

- **Don't:** `expectTypeOf(x).toMatchTypeOf<Foo>()`; `const _: Foo = { … }` "does
  it compile" smokes; asserting `typeof entry.code === 'number'` on a typed field.
- Skymap deleted its whole `tests/@types/` tree for exactly this reason — it was
  the type system typing itself.

### No constant / registry restatements

Asserting a literal, a default object, or an **exact registry entry list** back at
itself is a change-detector. Every legitimate addition breaks it, and the failure
it "guards against" — accidentally deleting a static literal — is already plainly
visible in the `git diff` a human reviews.

- **Don't:** `expect(DEFAULT_SETTINGS).toEqual({ … })`; `expect(FILTER_IDS).toEqual([ …8 ids… ])`.
- **Do:** keep the **structural invariants** — `id === key`, non-empty `label`,
  no duplicate codes. Those catch real copy-paste bugs and don't break when the
  set legitimately grows.

### No clamp-boundary tests

At `x === bound`, `Math.min`/`Math.max` return the bound under **either**
comparison operator, so a "returns the floor at the exact floor" test is
observationally vacuous — it can only fail if the bound _constant_ changes, which
makes it a CONSTANT restatement in disguise.

- **Don't:** "returns `<bound>` at the exact boundary" tests around a `clamp`.
- **Do:** keep boundary tests **only** where the two operators produce _different_
  outputs at the boundary — threshold **classifiers** (a colour-index cut, a
  filter-count bucket) with `≤` semantics. There, `<` vs `<=` genuinely
  reclassifies the boundary value, so the test is load-bearing. The mechanical
  rule: **a boundary test stays iff the two operators are observationally
  distinguishable at the boundary.**

### No MIRROR tests

Never compute the expected value with the **same formula or function the source
uses**. Importing the function under test to build the expectation, or copying its
body into the test, makes the assertion a tautology: it passes as long as the code
equals itself, so it can't catch a wrong formula — the bug flows into both sides.

- **Don't:** `expect(project(p)).toEqual(projectExpected(p))` where
  `projectExpected` is the same maths; `expect(f(x)).toBe(f(x))`; re-deriving the
  expected pack value with the source's own bit-shift expression.
- **Do:** assert against **hand-computed** values (a number you worked out on
  paper), a **round-trip** (`decode(encode(x)) === x`), or an **independent
  property** — monotonicity, a conservation invariant, symmetry, a known fixed
  point. Those fail when the formula is wrong; a mirror never does.

### No source-text greps

A test that `readFileSync`s the source and asserts a substring is a
**rename-detector**, not a behavior test. It passes broken behavior as long as the
string is present and fails correct behavior the moment someone renames a variable.

- **Don't:** `expect(src).toContain('const MAX_ZOOM = 6')`; asserting a function is
  called by grepping for its name in the file text.
- **Do:** exercise the behavior through the public surface and assert the observable
  result.

### No full-object golden snapshots of presentation data

A `toMatchSnapshot` / `toEqual` over an entire formatted hover-card payload, status
object, or label bundle forces a **re-bless on every legitimate field or format
tweak** — so the snapshot trains reviewers to re-bless blindly, which is exactly
when a real regression slips through.

- **Don't:** snapshot the whole formatted object.
- **Do:** pin the **specific branch behaviors** you care about with targeted
  assertions — "exposure formats as ks with 1 decimal", "a single-filter skycell
  omits the colour row" — each a line that
  fails for one reason.

## Keep-rules — load-bearing tests that _look_ like constant tests

These assert literals too, but the literal is a **contract with something outside
the test's control** (bytes on disk, another language, upstream data, a past bug).
Deleting them loses real coverage. Keep them.

- **On-disk / persisted format tests.** The shape of `skycells.json` as the index
  builder writes it and the explorer reads it: a changed field silently mis-decodes
  shipped data. The test is the enforcement of that contract
  ([`simplicity.md`](simplicity.md) #8).
- **Parser tests against fixture data.** A parser test that feeds real fixture rows
  (an `s_region` string, a MAST inventory line) and asserts the decoded record is
  testing the **contract with upstream data**. That's a genuine external interface,
  not a self-restatement.
- **Regression tests citing bug history.** A test whose comment names the bug it
  reproduces is load-bearing by construction — it fails exactly when the specific
  bug returns.
- **Behavioral tests of pure functions with hand-computed expectations.** Even a
  one-line pure helper deserves a test whose expected value was computed
  _independently_ of the implementation. Simplicity is not a reason to skip it; a
  mirror is (see above).

## React component test gotchas

Two mechanical traps that waste a full debug-fix loop in `@testing-library/react`
tests. Neither is about _what_ to test — both are about a test that asserts the
right thing but drives the component wrong, so it fails (or silently passes) for a
reason that has nothing to do with the code under test.

### Toggle controlled checkboxes with `fireEvent.click`, never `fireEvent.change`

For a **controlled checkbox**, use `fireEvent.click(checkbox)` — NOT
`fireEvent.change(checkbox, { target: { checked } })`.

React reads the checkbox's native DOM `checked` property inside its synthetic
`onChange`; a `{ target: { checked } }` stub never sets that native property, so
`e.target.checked` is wrong and the handler effectively never fires the asserted
value (the assertion sees 0 calls). `fireEvent.change` _does_ work for
range / `<select>` / text inputs, because those carry a string `value` — checkboxes
are the exception, because their signal is a boolean property, not `value`.

`fireEvent.click` toggles the DOM `checked` **before** `onChange` fires (checked →
click → `false`, unchecked → click → `true`), so seed the initial prop/store state
such that a single click produces the value you assert.

### Type mock callbacks — `vi.fn<() => void>()`, never bare `vi.fn()`

A bare `vi.fn()` has type `Mock<Procedure | Constructable>`, which is **not**
assignable where a concrete callback signature is expected — an injected
`onSelect: () => void` prop, any callback field. `tsc` rejects it at the construction literal, so the failure is a
typecheck break, not a test failure.

Type the mock at creation against the target signature —
`vi.fn<() => void>()`, `vi.fn<(sel: string | null) => void>()` — and type helper
options as that signature, not `ReturnType<typeof vi.fn>`.

## When a test is flagged

When a reviewer (or the `entanglement-radar` / `code-review` pass) flags a test as
one of the anti-patterns above, **the default is delete, not defend.** The burden
is on keeping it: name the real bug it catches that no other test or compiler check
does. If you can't, it's a tollbooth — remove it.
