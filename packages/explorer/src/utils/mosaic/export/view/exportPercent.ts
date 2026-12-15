/** A running export's progress in whole percent, rounded down: 100 only once every tile is read back. */
export function exportPercent(done: number, total: number): number {
    return Math.floor((done / total) * 100);
}
