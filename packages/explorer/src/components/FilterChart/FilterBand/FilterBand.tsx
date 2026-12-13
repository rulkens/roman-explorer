/**
 * FilterBand — one filter's shape and label inside the FilterChart SVG.
 *
 * A band in the mix wears its own hue (`--color-filter-<id>`); any other lit band is grey, and a
 * band the skycell or selection lacks is a dim outline. With `onPick` a lit band is a button over
 * its `hit` box that opens the filter's colour menu; the image colour shows there, never on the band.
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
    FILTER_COLOUR_LUMINANCE_NOTE,
    FILTER_COLOUR_OFF,
} from '../FilterColourMenu/FilterColourMenu.constants';
import { pickName } from '../../../utils/color/pickName';
import styles from './FilterBand.module.css';

export type FilterBandProps = {
    readonly layout: BandLayout;
    readonly label: string;
    readonly lit: boolean;
    /** 'off' when the filter has no layer in the mix. */
    readonly pick: MixPick;
    readonly autoColour?: Vec3;
    /** The luminance step's filter, mixed: its colour menu offers Off only. */
    readonly luminance: boolean;
    readonly onPick?: (pick: MixPick) => void;
};

function FilterBand({
    layout,
    label,
    lit,
    pick,
    autoColour,
    luminance,
    onPick,
}: FilterBandProps): ReactNode {
    const { hit } = layout;
    const menuId = useId();
    return (
        <g
            className={cx(
                styles.root,
                layout.wide && styles.wide,
                !lit && styles.missing,
                pick !== 'off' && styles.mixed,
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
            {lit && onPick && (
                <foreignObject x={hit.x} y={hit.y} width={hit.width} height={hit.height}>
                    <button
                        type="button"
                        className={styles.hit}
                        popoverTarget={menuId}
                        aria-haspopup="listbox"
                        aria-label={[
                            label,
                            luminance
                                ? FILTER_COLOUR_LUMINANCE_NOTE
                                : pickName(pick, FILTER_COLOUR_AUTO, FILTER_COLOUR_OFF),
                        ].join(', ')}
                    />
                    <FilterColourMenu
                        id={menuId}
                        filter={layout.filter}
                        pick={pick}
                        autoColour={autoColour}
                        luminance={luminance}
                        onPick={onPick}
                    />
                </foreignObject>
            )}
        </g>
    );
}

export default FilterBand;
