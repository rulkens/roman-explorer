/** Pixels within `k` σ of the sky fade to the sky; σ is the level's own noise (MJy/sr). */
export type FadeStep = { kind: 'fade'; k: number };
