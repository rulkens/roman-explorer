/** Tone on OKLab lightness: `contrast` is a power curve about the pivot L (1 = none); `curve` the output L at the
 * CURVE_KNOTS fixed inputs L = 0, ¼, ½, ¾, 1, non-decreasing, each 0–1 (its ends are the output black and white). */
export type ToneStep = { kind: 'tone'; contrast: number; curve: number[] };
