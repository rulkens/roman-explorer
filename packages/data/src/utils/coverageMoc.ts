import { HP_ORDER } from '../skycells.constants';

/** Coverage MOC (JSON form Aladin reads): the sorted, unique order-HP_ORDER cells. */
export function coverageMoc(hps: number[]): { [order: string]: number[] } {
    return { [HP_ORDER]: [...new Set(hps)].sort((a, b) => a - b) };
}
