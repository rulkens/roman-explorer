/**
 * The press bench's command-line arguments.
 * `url`: the running explorer's origin, no trailing slash. `field`: run only this field id, else all.
 * `out`: the run's output folder. `writeBaseline`: replace the scored frames' entries in baseline.json.
 */
export type BenchArgs = { url: string; field: string | null; out: string; writeBaseline: boolean };
