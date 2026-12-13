/** Scales OKLab chroma: `saturation` everywhere (1 = none), `vibrance` 0–1 lifting the muted colours most. */
export type SaturationStep = { kind: 'saturation'; saturation: number; vibrance: number };
