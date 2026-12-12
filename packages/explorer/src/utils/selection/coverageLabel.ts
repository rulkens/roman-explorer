import { COVERAGE_COUNT_SEPARATOR } from './selection.constants';

/** A filter on only some of the skycells carries its count (`F146·4`); one on all stays bare. */
export function coverageLabel(filter: string, count: number, skycellCount: number): string {
    return count < skycellCount ? `${filter}${COVERAGE_COUNT_SEPARATOR}${count}` : filter;
}
