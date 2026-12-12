import type { Moc } from '../../@types/skycells/Moc';

/** A MOC of `order` pixels where four complete NESTED siblings collapse into their parent, recursively. */
export function normaliseMoc(pixels: number[], order: number): Moc {
    const moc: Moc = {};
    let level = [...new Set(pixels)];
    for (let o = order; o >= 0 && level.length; o--) {
        const siblings = new Map<number, number>(); // parent -> children present
        for (const pixel of level) siblings.set(pixel >> 2, (siblings.get(pixel >> 2) ?? 0) + 1);
        const kept = level.filter((pixel) => o === 0 || siblings.get(pixel >> 2)! < 4);
        if (kept.length) moc[o] = kept.sort((a, b) => a - b);
        level = o === 0 ? [] : [...siblings].filter(([, n]) => n === 4).map(([parent]) => parent);
    }
    return moc;
}
