const DECIMALS = 1e6;

/** Parses a MAST `POLYGON ICRS ra dec ...` region into [ra, dec] degrees rounded to 6 places. */
export function parseSRegion(sRegion: string): [number, number][] | null {
    const parts = sRegion.trim().split(/\s+/);
    if (parts[0] !== 'POLYGON') return null;
    const values = parts.slice(2).map(Number);
    if (values.length < 6 || values.length % 2 !== 0 || values.some(Number.isNaN)) return null;
    const corners: [number, number][] = [];
    for (let i = 0; i < values.length; i += 2) {
        corners.push([
            Math.round(values[i] * DECIMALS) / DECIMALS,
            Math.round(values[i + 1] * DECIMALS) / DECIMALS,
        ]);
    }
    return corners;
}
