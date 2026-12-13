import type { GpuCheckResult } from '../../gpuCheck/@types/GpuCheckResult';

/**
 * One pass/fail row of seam-check: a drawn, seam, crack, edge or level-switch test.
 * `ratio` is the worst step / sigma of a row that must pass a step test, else null.
 * The launcher reads `ratio` to print each field's worst.
 */
export type SeamRow = GpuCheckResult & { ratio: number | null };
