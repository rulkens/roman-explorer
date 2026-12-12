---
paths:
  - "packages/explorer/src/components/**/*.{ts,tsx}"
---

**Store wiring lives in containers**: a component that touches the store (`useAppSelector`, `useAppDispatch`, `useAppStore`) is split into a props-only component and a `<Name>Container` in `packages/explorer/src/components/containers/` that selects, dispatches and renders it. Props-only components import nothing from the store.

**A component names its props `<Name>Props`**: in `<Name>.tsx` the props type is `type <Name>Props = { … }`, never a bare `Props` or another `*Props` name, never an inline `{ … }` on the parameter.

No test enforces either rule yet; hold them in review.
