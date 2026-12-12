/** One named check run in the page; `detail` says what was measured, pass or fail. */
export type GpuCheckResult = { name: string; pass: boolean; detail: string };
