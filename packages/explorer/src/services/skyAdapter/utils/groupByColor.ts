import type { Skycell } from '@roman-explorer/data/skycells/Skycell';

/** Splits skycells by the colour `colorOf` gives them, keeping their order within a colour. */
export function groupByColor(
    skycells: Skycell[],
    colorOf: (s: Skycell) => string,
): Map<string, Skycell[]> {
    const byColor = new Map<string, Skycell[]>();
    for (const cell of skycells) {
        const color = colorOf(cell);
        const group = byColor.get(color);
        if (group) group.push(cell);
        else byColor.set(color, [cell]);
    }
    return byColor;
}
