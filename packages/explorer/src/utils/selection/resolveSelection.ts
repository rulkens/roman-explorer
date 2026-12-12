import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { Selection } from '../../@types/selection/Selection';
import type { SkycellCache } from '../../@types/skycells/SkycellCache';
import { selectSkycellsInPolygon } from './selectSkycellsInPolygon';

/** An area too large for the API selects nothing: the cache holds only part of it, and a partial answer reads as complete. */
export function resolveSelection(
    selection: Selection,
    cache: SkycellCache,
    areaTooWide: boolean,
): Skycell[] {
    if (selection.kind === 'skycell') {
        const cell = cache.byName.get(selection.name);
        return cell ? [cell] : [];
    }
    if (selection.kind === 'area' && !areaTooWide)
        return selectSkycellsInPolygon([...cache.byName.values()], selection.polygon);
    return [];
}
