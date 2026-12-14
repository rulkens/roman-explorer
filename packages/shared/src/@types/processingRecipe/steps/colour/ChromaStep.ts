/**
 * ProcessingRecipe step "Colour noise": colour fades to grey where the weakest colour group's SNR is under `fade` σ
 * (0 = no fade). Absent is the identity.
 */
export type ChromaStep = { kind: 'chroma'; fade: number };
