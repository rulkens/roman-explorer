/** A pixel less than `k` σ above the sky fades toward it, reaching it at the sky and below; σ is the drawn level's own
 * noise (MJy/sr). */
export type FadeStep = { kind: 'fade'; k: number };
