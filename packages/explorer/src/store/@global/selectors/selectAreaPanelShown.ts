import type { RootState } from '../../../@types/store/RootState';
import { selectExportJob } from '../../export/selectors';
import { selectHasSelection } from '../../selection/selectors';

/** A selection shows the area panel, and so does a running export, so its progress and Cancel never vanish. */
export function selectAreaPanelShown(state: RootState): boolean {
    return selectHasSelection(state) || selectExportJob(state).kind === 'running';
}
