/**
 * One visit's decoded science image (MJy/sr) and context, `planes` planes of it
 * (layout: `contextInputs`).
 */
export type VisitScience = { data: Float32Array; context: Uint32Array; planes: number };
