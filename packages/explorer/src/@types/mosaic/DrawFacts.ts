/**
 * What the GPU has to draw with right now: the facts a step's `idle` reads.
 * `drawing`: a mosaic is loading or drawn for the selection (none while the mix is empty or the area is capped).
 * `sigmaAvailable`: every mixed filter has its pooled level-0 σ; a layer without one draws Softness.
 * `mixMeasured`: every mixed filter has pooled stats, which balance's anchors need.
 */
export type DrawFacts = { drawing: boolean; sigmaAvailable: boolean; mixMeasured: boolean };
