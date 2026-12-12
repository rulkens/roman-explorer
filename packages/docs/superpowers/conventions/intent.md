# Intent — separating what the user wants from what the system does

> **Audience.** Anyone organizing, writing, or refactoring explorer state. This is
> the lens we use to decide _where a piece of state lives_ and _who is allowed to
> change it_ — the state-shaped companion to [`simplicity.md`](simplicity.md),
> which is value-shaped. It distils Steven Wittens' "Intent" / effect /
> reconciliation writing (acko.net), as adopted in skymap.
>
> **Status.** Principles doc — advisory, but the Do/Don't lines are the
> prescriptions. The explorer's state stack is **Redux Toolkit + redux-saga**
> (not installed yet): the store is the Intent home, selectors derive, sagas are
> the effects layer. This doc is the target from the first line of state code.

## TL;DR

**Intent is the source of truth you mutate; everything the view reads is
_derived_ from it.** The user expresses Intent; the system continuously,
non-destructively _validates_ Intent into State; State drives the View. State
flows one way and never flows back.

```
Intent  ──validate──▶  derived State  ──▶  View
(mutate this)          (compute, never store)    (React / sky widget)
```

The whole job is: **one home for Intent, a single write path into it, and no
mirrors of anything derived from it.** A value reachable only through a mutable
place that a second path reads "for truth" is the stale-state bug — by
construction, not by accident.

## The four layers

Every piece of runtime state is exactly one of these. Classifying it is the first
question; it decides where the state lives and who may write it.

| Layer | What it is | Where it lives | Who writes it |
| --- | --- | --- | --- |
| **Intent** | The user-space source of truth. Discrete, snapshot-able, _may name things that aren't realizable yet_. | The Redux store. | Only dispatched actions (RTK reducers). |
| **Derived State** | The continuous, non-destructive _validation_ of Intent (+ data). | Nowhere — computed on read (selectors), or memoized. | Nobody. It is a pure function of its inputs. |
| **View** | Pixels and DOM. | React and the sky widget. | Rendering, from a fresh derived snapshot. |
| **Resource** | Imperative, lifecycle-bound things: the Aladin Lite instance and its live view, fetched images, caches. | Imperative handles behind one adapter. | The adapter and sagas, imperatively. Read-only consumers of derived State. |

### Intent — the source of truth you mutate

Intent is what the user _wants_, captured as plain serializable data. Here that is:
the box selection, the clicked skycell, the colour mix (filters and picked colours) and mosaic
opacity, the search target. Three properties make Intent Intent:

1. **It is the single source of truth.** Nothing downstream is authoritative;
   everything else is derived from Intent.
2. **It may reference things that aren't realizable yet.** A selected skycell
   can name a filter whose preview hasn't loaded; a deep-linked selection can
   exist before the index has. Intent is not gated on the world being ready —
   validation handles that, continuously.
3. **It is mutated only through a single write path.** No nested field mutation,
   no second copy in a component or widget closure, no React `useState` mirror.
   One write path is what makes "who writes this?" answerable with a single name.

### Derived State — validate continuously, never store

Everything the view needs that _isn't_ raw Intent is derived: which skycells the
box touches, the coverage line per filter, the default colour mix, whether a
mosaic is ready to show. The rule:

> **Derived State is computed on read (or memoized), never stored as a second
> authoritative copy.** A selector recomputes from Intent and the index; it is
> never cached by hand and synced. That is the model — extend it, don't add mirrors.

Validation is _non-destructive and continuous_: the same Intent always yields the
same State, and we re-run it as inputs change rather than mutating a stored result
in place.

### View and Resource

The View is drawn from a fresh derived snapshot. Resources (the Aladin Lite
instance, image caches) are imperative and **read-only consumers** of derived
State: a widget adapter must never cache what Intent owns (see `simplicity.md`
#5/#8).

The **live sky view** (centre, zoom) is the deliberate carve-out: it changes on
every drag, so it is a Resource, not Intent. Moving the view must not re-run any
validation; only what the user _chose_ (a selection, a search target) is Intent.

## Prescriptions

### 1. One home for Intent, a single write path

Every Intent value has exactly one home and is changed only by dispatching an
action. No component or widget holds its own authoritative copy; no React
component mirrors it in `useState`; no code mutates a nested field outside a
reducer.

- **Do:** route every change through one action; read via a selector.
- **Don't:** keep an optimistic React copy "for snappiness," or let a widget
  closure be the truth for something a panel also shows.

### 2. Name the single reader and single writer — a mismatch is a mirror

This is `simplicity.md`'s sharpest line, and it _is_ the stale-state test. For any
state, name who writes it and who reads it for truth. If a field is written by one
path and read-for-truth by another, it is a mirror — fold it to one home (usually:
delete the copy, derive it).

### 3. Intent stays serializable

Intent is plain data — maps, records, arrays, primitives. No `Set`s (use
`Record<string, true>`), no class instances, no widget handles. Serializable
Intent is what lets a view be _deep-linked_ and the state be _inspected_;
non-serializable Intent forecloses both. (RTK's serializability check enforces
this in dev.)

### 4. Effects are sagas that react to Intent, in one place

Side effects — fetching previews, driving the sky widget, writing the URL — are
consequences of Intent changing, and belong in redux-saga, not scattered across
reducers, selectors or components. A saga `take`s an action and calls the
adapter or the network; reducers stay pure. Keep the set of writer actions each
saga listens to in one exported constant, so a new writer can't satisfy one
consumer while starving another.

## Resources and derived state across the store boundary

The four-layer table says resources stay imperative and out of the store. That
leaves the question every derived value eventually hits: **how does a pure,
memoized derivation combine Intent (in the store) with a heavy resource — decoded
image data, the widget — that must never enter the store, and how does a React
consumer re-render when the _resource_ changes, not just the Intent?**

The derived value is `D = f(Intent, Resource)`. Notification is the hard part: the
consumer subscribes to the store, and the resource isn't in it. Two tempting wrong
turns, both of which reintroduce the staleness class this doc exists to kill:

- **Copying the resource into the store** to make it subscribable — a mirror, by
  construction.
- **Reaching into a mutable singleton inside the selector** — breaks purity _and_
  memoization: the output depends on something the inputs don't capture, so
  nothing can tell when to recompute.

### The rule: store a descriptor, dereference at the edge

> The store holds Intent **plus serializable _descriptors_ of resources** — ids,
> versions, readiness flags — never the resource bytes. Derived values are pure
> functions of `(Intent, descriptor, dereferenced-resource)`; the resource is
> dereferenced **as late as possible, at the resolver's edge**, and its
> **identity** (the descriptor) is what drives memoization and change-notification.

Split "a selector that needs a resource" into two pure pieces:

```ts
// 1. A pure STORE selector — sees only what's in the store. Returns Intent.
export function selectSelectedSkycell(state: RootState): string | null {
  return state.selection.skycell;
}

// 2. A pure RESOLVER — fed the resource explicitly, memoized on its identity.
//    NOT a store selector: its inputs aren't all in the store.
export function resolveSkycell(name: string | null, index: SkycellIndex): Skycell | null {
  // ...dereference the index HERE, at the edge, and build the derived value.
}
```

The descriptor closes the notification gap. A saga dispatches
`previewLoaded({ skycell, filter, generation })` from the one place a preview
lands, so "this preview is ready at generation N" is a store fact, and a
consumer keys its `useMemo` on `[ref, generation]`. A deep-linked selection whose
preview hasn't loaded resolves to `null`, then re-resolves the instant the
generation bumps — no echo callback, no mirror, no stale copy. The bytes stay
imperative; only their identity crosses into the store. If you find yourself
wanting to put the resource in the store to make a view update, reach for the
descriptor instead.

## The boundary — what is Intent vs. derived vs. resource

When you add state, classify it before you place it:

| Goes in the store (Intent) | Is derived (compute / memoize) | Stays imperative (Resource) |
| --- | --- | --- |
| box selection, clicked skycell | skycells touched by the box | the Aladin Lite instance |
| colour mix, mosaic opacity | coverage per filter, default mix | the live view centre and zoom |
| anything React currently mirrors in `useState` | is-ready flags, counts | fetched images, caches |

A useful smell test: **if dispatching it 60×/second would be absurd, it is not
Intent.** Per-frame data (view centre during a drag, hover position) is derived or
resource, never dispatched.

## Checklist

A quick pass when adding or reviewing state:

- Which **layer** is this — Intent, derived, View, or Resource? Place it accordingly.
- Does this Intent have **one home** and a **single write path**? Or is there a
  closure copy / a React mirror / an in-place mutation outside a reducer?
- Can I name the **single reader and single writer**, and do they agree? (Mismatch
  = mirror = fold to one home.)
- Is this thing I'm about to _store_ actually **derivable**? Derive it instead.
- Is the Intent **serializable** (no Sets, no class instances, no widget handles)?
- Is the effect in a **saga**, not a reducer, selector or component?
- Would dispatching this **60×/second** be absurd? Then it's not Intent.

See also: [`simplicity.md`](simplicity.md) (value × time, single source of truth).
