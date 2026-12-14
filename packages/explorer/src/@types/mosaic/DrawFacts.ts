/**
 * What the GPU has to draw with right now: the facts a step's `idle` reads.
 * `sigmaAvailable`: every mixed filter has its pooled level-0 σ; a layer without one draws Softness.
 * `mixMeasured`: every mixed filter has pooled stats, which balance's anchors need.
 */
export type DrawFacts = { sigmaAvailable: boolean; mixMeasured: boolean };
