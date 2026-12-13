/**
 * A multi-order coverage map (MOC) in Aladin's JSON form.
 * NESTED HEALPix pixel numbers, sorted, keyed by HEALPix order.
 */
export type Moc = { [order: string]: number[] };
