import type { AreaMessageKind } from '../../../@types/selection/AreaMessageKind';
import type { RootState } from '../../../@types/store/RootState';
import { areaMessageKind } from '../../../utils/selection/areaMessageKind';
import { selectAreaStatus } from '../../skycells/selectors';
import { selectAreaSkycells } from './selectAreaSkycells';

/** Why the area panel shows a message instead of its content, or null when it has skycells to show. */
export function selectAreaMessageKind(state: RootState): AreaMessageKind | null {
    return areaMessageKind(selectAreaStatus(state), selectAreaSkycells(state).length);
}
