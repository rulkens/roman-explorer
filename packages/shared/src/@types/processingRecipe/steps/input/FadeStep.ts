/**
 * ProcessingRecipe step that fades faint pixels into the sky.
 * A pixel less than `k` σ above the sky fades toward it, reaching it at the sky and below.
 * σ is the drawn level's own pooled noise (MJy/sr); a layer without one does not fade.
 */
export type FadeStep = { kind: 'fade'; k: number };
