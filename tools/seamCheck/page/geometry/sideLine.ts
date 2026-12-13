import type { EdgeSide } from '@roman-explorer/data/@types/levels/EdgeSide';
import type { LevelManifest } from '@roman-explorer/data/@types/levels/LevelManifest';
import type { SeamLine } from '../../@types/SeamLine';

/** One side of a coadd's core: core pixel edges sit at -0.5 and corePx - 0.5 (chunkMesh's convention). */
export function sideLine({ wcs, corePx }: LevelManifest, side: EdgeSide, name: string): SeamLine {
    const [e, f] = [-0.5, corePx - 0.5];
    if (side === 'xLow') return { name, wcs, from: [e, e], to: [e, f], inward: [1, 0] };
    if (side === 'xHigh') return { name, wcs, from: [f, e], to: [f, f], inward: [-1, 0] };
    if (side === 'yLow') return { name, wcs, from: [e, e], to: [f, e], inward: [0, 1] };
    return { name, wcs, from: [e, f], to: [f, f], inward: [0, -1] };
}
