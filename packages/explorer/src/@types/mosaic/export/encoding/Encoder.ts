import type { BandSlice } from './BandSlice';
import type { FilePlan } from './FilePlan';
import type { FileWrite } from './FileWrite';

/**
 * A format's writer, pure of I/O: the files it needs and where each band's bytes land.
 * Both encoders satisfy one property: the fixed placements plus the placements of every
 * band cover each file exactly.
 */
export type Encoder = { files: FilePlan[]; place(slice: BandSlice): FileWrite[] };
