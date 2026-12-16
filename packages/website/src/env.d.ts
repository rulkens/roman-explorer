// Astro's client types (CSS modules, image imports) are otherwise reached only through the generated,
// gitignored .astro/types.d.ts, so a checkout that has not run `astro sync` would miss every `*.module.css`.
/// <reference types="astro/client" />
