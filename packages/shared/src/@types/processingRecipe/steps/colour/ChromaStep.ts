/**
 * ProcessingRecipe step "Colour noise": chroma blurred by a Gaussian of `radius` arcsec at a reduced resolution, and
 * faded to grey where the weakest colour group's SNR is under `fade` σ (0 = no fade). Absent is the identity.
 */
export type ChromaStep = { kind: 'chroma'; radius: number; fade: number };
