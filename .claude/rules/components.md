---
paths:
  - "packages/explorer/src/components/**/*.{ts,tsx,css}"
---

**Store wiring lives in containers**: a component that touches the store (`useAppSelector`, `useAppDispatch`, `useAppStore`) is split into a props-only component and a `<Name>Container` in `packages/explorer/src/components/containers/` that selects, dispatches and renders it. Props-only components import nothing from the store.

**A component names its props `<Name>Props`**: in `<Name>.tsx` the props type is `type <Name>Props = { … }`, never a bare `Props` or another `*Props` name, never an inline `{ … }` on the parameter.

**Never race a composed CSS property**: a class does not redeclare a property its `composes` classes set, and a modifier class beside a composing class (`cx(styles.root, styles.armed)`) does not either; vary through a custom property the shared class reads (`--panel-border`, `--panel-fg`) or an opt-in class. `tests/conventions/cssComposes.test.ts` enforces it; see the create-component skill, 5b-2.

No test enforces the two rules above yet; hold them in review.
