import { AREA_SIGNIFICANT_DIGITS } from './format.constants';

/** A sky area in square degrees, three significant figures: `176 deg²`, `4.03 deg²`, `0.52 deg²`. */
export function formatArea(deg2: number): string {
    return `${Number(deg2.toPrecision(AREA_SIGNIFICANT_DIGITS))} deg²`;
}
