/** The tone step as the output pass draws it: `curve` the knots' output L, `tangents` their slopes dL′/dL
 * (monotoneTangents), both CURVE_KNOTS long. Identity: contrast 1, knots k / 4, tangents 1. */
export type ToneParams = { contrast: number; curve: number[]; tangents: number[] };
