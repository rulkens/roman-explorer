import type { RootState } from '../store/RootState';
import type { SelectedArea } from '../selection/SelectedArea';

export type MosaicInputs = SelectedArea & { override: RootState['color']['override'] };
