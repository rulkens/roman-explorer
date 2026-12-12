import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

export function programIds(skycells: Skycell[]): number[] {
    return [...new Set(skycells.flatMap((cell) => cell.programs.map((p) => p.id)))].sort(
        (a, b) => a - b,
    );
}
