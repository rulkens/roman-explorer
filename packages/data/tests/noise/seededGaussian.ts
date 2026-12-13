/** Test-only: `count` N(0, sigma) values from a Box–Muller over a fixed LCG, the same every run. */
export function seededGaussian(count: number, sigma: number, seed = 1): Float32Array {
    let state = seed >>> 0;
    // Numerical Recipes' LCG; +1 keeps u in (0, 1] so the log never sees 0.
    const uniform = () => {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        return (state + 1) / 2 ** 32;
    };
    const out = new Float32Array(count);
    for (let i = 0; i < count; i++)
        out[i] = sigma * Math.sqrt(-2 * Math.log(uniform())) * Math.cos(2 * Math.PI * uniform());
    return out;
}
