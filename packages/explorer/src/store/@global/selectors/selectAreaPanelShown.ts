import type { RootState } from '../../../@types/store/RootState';
import { selectExportBusy } from '../../export/selectors';
import { selectHasSelection } from '../../selection/selectors';

/** A selection shows the area panel, and so does an export under way, so its progress and Cancel never vanish. */
export function selectAreaPanelShown(state: RootState): boolean {
    return selectHasSelection(state) || selectExportBusy(state);
}
