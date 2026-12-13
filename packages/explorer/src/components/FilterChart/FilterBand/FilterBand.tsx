/**
 * FilterBand — one filter's shape and label inside the FilterChart SVG.
 *
 * A band in the mix wears its own hue (`--color-filter-<id>`); any other lit band is grey, and a
 * band the skycell or selection lacks is a dim outline. The image colour shows in the dot under the
 * band, never on the band: filled with `colour`, a ring when the filter takes no hue. With `onPick` a
 * lit band is a button over its `hit` box that opens the filter's colour menu.
 */

import cx from 'classnames';
import type { CSSProperties, ReactNode } from 'react';
import { useId } from 'react';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import type { MixPick } from '../../../@types/color/MixPick';
import type { BandLayout } from '../../../@types/filters/BandLayout';
import { FILTER_CHART_GEOMETRY } from '../FilterChart.constants';
import FilterColourMenu from '../FilterColourMenu/FilterColourMenu';
import {
    FILTER_COLOUR_AUTO,
    FILTER_COLOUR_OFF,
} from '../FilterColourMenu/FilterColourMenu.constants';
import { cssRgb } from '../../../utils/color/css/cssRgb';
import { pickName } from '../../../utils/color/pickName';
import styles from './FilterBand.module.css';

/**
 * Props of one filter's band in the FilterChart SVG.
 * `layout` is its precomputed shape, label spot and hit box.
 * `lit`: the skycells have this filter.
 * Without `onPick` the band is display only.
 */
export type FilterBandProps = {
    readonly layout: BandLayout;
    readonly label: string;
    readonly lit: boolean;
    /** 'off' when the filter has no layer in the mix. */
    readonly pick: MixPick;
    /** What the image draws this filter as; absent when it draws nothing or the caller does not know. */
    readonly colour?: Vec3;
    /** Why this filter takes no colour, else null: its colour menu disables the six hues and says why. */
    readonly noHue: string | null;
    readonly onPick?: (pick: MixPick) => void;
};

function FilterBand({
    layout,
    label,
    lit,
    pick,
    colour,
    noHue,
    onPick,
}: FilterBandProps): ReactNode {
    const { hit, dot } = layout;
    const menuId = useId();
    const mixed = pick !== 'off';
    const fill = mixed && noHue === null ? colour : undefined;
    return (
        <g
            className={cx(
                styles.root,
                layout.wide && styles.wide,
                !lit && styles.missing,
                mixed && styles.mixed,
            )}
            style={
                {
                    '--band-hue': `var(--color-filter-${layout.filter.toLowerCase()})`,
                    '--band-start': hit.x / FILTER_CHART_GEOMETRY.width,
                    '--band-end': (hit.x + hit.width) / FILTER_CHART_GEOMETRY.width,
                } as CSSProperties
            }
        >
            <path className={styles.shape} d={layout.path} />
            {/* The button's name carries the label and the pick; read once. */}
            <text
                className={styles.label}
                x={layout.label.x}
                y={layout.label.y}
                textAnchor={layout.label.anchor}
                aria-hidden="true"
            >
                {label}
            </text>
            {(fill || (mixed && noHue !== null)) && (
                <circle
                    className={styles.dot}
                    cx={dot.x}
                    cy={dot.y}
                    r={FILTER_CHART_GEOMETRY.dotRadius}
                    style={{ '--dot-colour': fill && cssRgb(fill) } as CSSProperties}
                />
            )}
            {lit && onPick && (
                <foreignObject x={hit.x} y={hit.y} width={hit.width} height={hit.height}>
                    <button
                        type="button"
                        className={styles.hit}
                        popoverTarget={menuId}
                        aria-haspopup="listbox"
                        aria-label={[
                            label,
                            pickName(pick, FILTER_COLOUR_AUTO, FILTER_COLOUR_OFF),
                            ...(noHue ? [noHue] : []),
                        ].join(', ')}
                    />
                    <FilterColourMenu
                        id={menuId}
                        filter={layout.filter}
                        pick={pick}
                        autoColour={pick === 'auto' ? colour : undefined}
                        noHue={noHue}
                        onPick={onPick}
                    />
                </foreignObject>
            )}
        </g>
    );
}

export default FilterBand;
