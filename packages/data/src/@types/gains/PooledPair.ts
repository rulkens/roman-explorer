/**
 * One key pair's shared slope s over all its cells (`poolKeyPair`), an edge of the gain solve:
 * d = ln s = ln g_a − ln g_b, w = s²/σ_s² its inverse variance, `cells` the observations that
 * contributed (two bins or more) and `chi2` the fit's reduced χ².
 */
export type PooledPair = {
    a: string;
    b: string;
    d: number;
    w: number;
    cells: number;
    chi2: number;
};
