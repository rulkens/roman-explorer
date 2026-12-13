import type { GpuCheckResult } from '../../gpuCheck/@types/GpuCheckResult';

/** One row of the check; `ratio` is the worst step / sigma of a row that must pass a step test, else null, so
 * the launcher can print each field's worst. */
export type SeamRow = GpuCheckResult & { ratio: number | null };
