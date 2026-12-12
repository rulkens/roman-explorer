import type { SelectedArea } from '../../../@types/selection/SelectedArea';
import type { RootState } from '../../../@types/store/RootState';

/** What the sagas resolve skycells from: the selection and the area fetch's verdict. A fresh object per call, so sagas only, never useAppSelector. */
export function selectSelectedArea({ selection, skycells }: RootState): SelectedArea {
    return { current: selection.current, areaStatus: skycells.area.status };
}
