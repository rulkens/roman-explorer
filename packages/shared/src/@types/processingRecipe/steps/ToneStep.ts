/**
 * ProcessingRecipe step that shapes tone on OKLab lightness L.
 * `contrast` is a power curve about the pivot L (1 = none).
 * `curve` is the output L at the CURVE_KNOTS fixed inputs L = 0, ¼, ½, ¾, 1.
 * The curve is non-decreasing, each knot 0–1.
 * Its ends are the output black and white.
 */
export type ToneStep = { kind: 'tone'; contrast: number; curve: number[] };
