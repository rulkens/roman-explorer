/**
 * ProcessingRecipe step that scales OKLab chroma, after the tone step.
 * `saturation` scales it everywhere (1 = none).
 * `vibrance` 0–1 lifts the muted colours most.
 */
export type SaturationStep = { kind: 'saturation'; saturation: number; vibrance: number };
