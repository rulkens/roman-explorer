import type { RootState } from '../store/RootState';

/** What the sagas resolve skycells from: the selection and the area fetch's verdict. */
export type SelectedArea = {
    current: RootState['selection']['current'];
    areaStatus: string;
};
