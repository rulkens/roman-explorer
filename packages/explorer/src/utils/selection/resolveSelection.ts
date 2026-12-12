import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { Selection } from '../../@types/selection/Selection';
import type { SkycellCache } from '../../@types/skycells/SkycellCache';
import { selectSkycellsInPolygon } from './selectSkycellsInPolygon';

export function resolveSelection(selection: Selection, cache: SkycellCache): Skycell[] {
    if (selection.kind === 'skycell') {
        const cell = cache.byName.get(selection.name);
        return cell ? [cell] : [];
    }
    if (selection.kind === 'area')
        return selectSkycellsInPolygon([...cache.byName.values()], selection.polygon);
    return [];
}
