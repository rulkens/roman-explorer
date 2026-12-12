import type { FetchStatus } from '../skycells/FetchStatus';
import type { Selection } from './Selection';

export type SelectedArea = { current: Selection; areaStatus: FetchStatus };
