import type { LevelImage } from '../../@types/levels/LevelImage';
import type { SkyGrid } from '../../@types/levels/SkyGrid';
import { CORE_PX } from '../levels/levels.constants';
import { SIGMA_MIN_COUNT, SKY_NODES } from './noise.constants';
import { robustSky } from './robustSky';

/**
 * The `robustSky` median of the spacing-wide window around each node, clipped to the image: an edge node
 * reads half a window, a corner a quarter, so no node reads past the core. Every pixel is read: a full
 * window on level 2 is 40 000 px, the σ grid's sample cap.
 */
export function skyGrid({ width, height, data }: LevelImage): SkyGrid {
    const spacing = width / (SKY_NODES - 1);
    if (width !== height || !Number.isInteger(spacing / 2))
        throw new Error(`${width}x${height} has no whole ${SKY_NODES}-node windows`);
    const from = (node: number) => Math.max(0, node * spacing - spacing / 2);
    const to = (node: number) => Math.min(width, node * spacing + spacing / 2);
    const finite = new Float32Array(spacing * spacing);
    const values: (number | null)[] = [];
    for (let i = 0; i < SKY_NODES; i++) {
        for (let j = 0; j < SKY_NODES; j++) {
            let count = 0;
            for (let y = from(i); y < to(i); y++) {
                for (let x = from(j); x < to(j); x++) {
                    const v = data[y * width + x];
                    if (Number.isFinite(v)) finite[count++] = v;
                }
            }
            values.push(robustSky(finite.subarray(0, count), SIGMA_MIN_COUNT)?.sky ?? null);
        }
    }
    return { nodes: SKY_NODES, level: Math.log2(CORE_PX / width), values };
}
