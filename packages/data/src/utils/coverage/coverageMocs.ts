import type { Moc } from '../../@types/skycells/Moc';
import { normaliseMoc } from './normaliseMoc';

/** One normalised MOC per filter count present, keyed by the count: `{ "1": Moc, … "8": Moc }`. */
export function coverageMocs(counts: Map<number, number>, order: number): { [count: string]: Moc } {
    const byCount = new Map<number, number[]>();
    for (const [pixel, count] of counts) {
        const list = byCount.get(count);
        if (list) list.push(pixel);
        else byCount.set(count, [pixel]);
    }
    return Object.fromEntries(
        [...byCount]
            .sort((a, b) => a[0] - b[0])
            .map(([count, list]) => [count, normaliseMoc(list, order)]),
    );
}
