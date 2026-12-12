// Stricter than Number(), which also takes hex, "Infinity" and "" (as 0). Dot only,
// like every other number field in the app.
export const COMPLETE = /^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i;
export const INCOMPLETE = /^[+-]?\.?$|^[+-]?(\d+\.?\d*|\.\d+)e[+-]?$/i;
