import type { FetchStatus } from '../skycells/FetchStatus';
import type { Selection } from './Selection';

/**
 * The selection with the area fetch's verdict: what sagas resolve skycells from.
 * `areaStatus` is the status of the 'area' fetch stream, the one a drawn box starts.
 */
export type SelectedArea = { current: Selection; areaStatus: FetchStatus };
