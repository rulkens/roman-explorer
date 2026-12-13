import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { MixLayer } from '../../@types/color/MixLayer';
import type { MixPick } from '../../@types/color/MixPick';
import type { MosaicState } from '../../@types/store/MosaicState';
import type { FetchStatus } from '../../@types/skycells/FetchStatus';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { areaMessageKind } from '../../utils/selection/areaMessageKind';
import { SELECT_HINT } from '../shared/selectHint.constants';
import FilterChart from '../FilterChart/FilterChart';
import {
    AREA_MESSAGES,
    CLOSE_LABEL,
    EXPOSURE_UNIT,
    MIX_EMPTY_HINT,
    NO_SELECTION_HEADING,
    PANEL_LABEL,
    programsText,
    skycellsHeading,
} from './AreaPanel.constants';
import styles from './AreaPanel.module.css';
import MixLegend from './MixLegend/MixLegend';
import MosaicStatus from './MosaicStatus/MosaicStatus';
import OpacitySlider from './OpacitySlider/OpacitySlider';

/**
 * Props of the selected-area panel: the selection's skycells, filters and colour mix.
 * `exposure` is preformatted (e.g. '1.2 ks'), the median exposure per filter.
 * `mix` is the mix resolved for this area, empty when there is nothing to colour.
 */
export type AreaPanelProps = {
    readonly areaStatus: FetchStatus;
    readonly skycellCount: number;
    readonly coverage: FilterCoverage[];
    readonly programs: number[];
    readonly exposure: string;
    readonly mix: MixLayer[];
    /** Each mixed filter's colour under the recipe; a filter it leaves out draws nothing. */
    readonly colours: Record<FilterId, Vec3>;
    readonly opacity: number;
    readonly mosaic: MosaicState;
    readonly onPick: (filter: string, pick: MixPick) => void;
    readonly onOpacity: (opacity: number) => void;
    readonly onClose: () => void;
};

function AreaPanel({
    areaStatus,
    skycellCount,
    coverage,
    programs,
    exposure,
    mix,
    colours,
    opacity,
    mosaic,
    onPick,
    onOpacity,
    onClose,
}: AreaPanelProps): ReactNode {
    const kind = areaMessageKind(areaStatus, skycellCount);
    return (
        <section className={styles.root} aria-label={PANEL_LABEL}>
            <header className={styles.header}>
                <h2 className={styles.heading}>
                    {kind ? NO_SELECTION_HEADING : skycellsHeading(skycellCount)}
                </h2>
                <Button variant="ghost" onClick={onClose}>
                    {CLOSE_LABEL}
                </Button>
            </header>
            {kind ? (
                <p className={styles.message} role="status">
                    {AREA_MESSAGES[kind]}
                </p>
            ) : (
                <>
                    <FilterChart
                        coverage={coverage}
                        skycellCount={skycellCount}
                        mix={mix}
                        colours={colours}
                        onPick={onPick}
                    />
                    {mix.length === 0 ? (
                        <p className={styles.message} role="status">
                            {MIX_EMPTY_HINT}
                        </p>
                    ) : (
                        <MixLegend
                            colors={Object.entries(colours).map(([filter, color]) => ({
                                filter,
                                color,
                            }))}
                        />
                    )}
                    <p className={styles.meta}>
                        {programs.length > 0 && programsText(programs)}
                        {exposure}
                        {EXPOSURE_UNIT}
                    </p>
                    <MosaicStatus mosaic={mosaic} skycellCount={skycellCount} />
                    <OpacitySlider opacity={opacity} onChange={onOpacity} />
                    <div className={styles.fineOnly}>
                        <p className={styles.hint}>{SELECT_HINT}</p>
                    </div>
                </>
            )}
        </section>
    );
}

export default AreaPanel;
