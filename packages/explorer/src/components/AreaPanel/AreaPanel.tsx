import type { ReactNode } from 'react';
import type { FilterId } from '@roman-explorer/shared/@types/filters/FilterId';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import CollapsibleSection from '@roman-explorer/shared/components/common/CollapsibleSection/CollapsibleSection';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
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
    NO_WEBGPU_TEXT,
    PANEL_LABEL,
    STEPS_TITLE,
    programsText,
    skycellsHeading,
} from './AreaPanel.constants';
import styles from './AreaPanel.module.css';
import MixLegend from './MixLegend/MixLegend';
import MosaicStatus from './MosaicStatus/MosaicStatus';

/**
 * Props of the selected-area panel: the selection's skycells, filters and colour mix.
 * `exposure` is preformatted (e.g. '1.2 ks'): the median over every skycell's filters.
 * `mix` is the mix resolved for this area, empty when there is nothing to colour.
 */
export type AreaPanelProps = {
    readonly areaStatus: FetchStatus;
    readonly skycellCount: number;
    readonly coverage: FilterCoverage[];
    readonly programs: number[];
    readonly exposure: string;
    readonly mix: MixLayer[];
    /** Each mixed filter's colour under the processing recipe; a filter it leaves out draws nothing. */
    readonly colours: Record<FilterId, Vec3>;
    /** The mixed filter the luminance step names (no colour of its own), else null. */
    readonly luminance: FilterId | null;
    /** The colour step is a map: no band takes a hue. */
    readonly colormap?: boolean;
    readonly mosaic: MosaicState;
    /** The processing recipe row and exposure controls; WebGPU's absence replaces them with a notice. */
    readonly processingRecipeControls: ReactNode;
    /** The step editor, folded under the status line; it goes with the controls when WebGPU is missing. */
    readonly steps: ReactNode;
    readonly devServer: boolean;
    readonly onPick: (filter: string, pick: MixPick) => void;
    readonly onRetry: () => void;
    readonly onRestart: () => void;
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
    luminance,
    colormap,
    mosaic,
    processingRecipeControls,
    steps,
    devServer,
    onPick,
    onRetry,
    onRestart,
    onClose,
}: AreaPanelProps): ReactNode {
    const kind = areaMessageKind(areaStatus, skycellCount);
    const gpuMissing = mosaic.gpu === 'unsupported';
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
            <div className={styles.body}>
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
                            luminance={luminance}
                            colormap={colormap}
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
                                luminance={luminance}
                            />
                        )}
                        <p className={styles.meta}>
                            {programs.length > 0 && programsText(programs)}
                            {exposure}
                            {EXPOSURE_UNIT}
                        </p>
                        {gpuMissing ? (
                            <p className={styles.message} role="status">
                                {NO_WEBGPU_TEXT}
                            </p>
                        ) : (
                            processingRecipeControls
                        )}
                        <MosaicStatus
                            mosaic={mosaic}
                            skycellCount={skycellCount}
                            devServer={devServer}
                            onRetry={onRetry}
                            onRestart={onRestart}
                        />
                        {!gpuMissing && (
                            <CollapsibleSection title={STEPS_TITLE}>{steps}</CollapsibleSection>
                        )}
                        <div className={styles.fineOnly}>
                            <p className={styles.hint}>{SELECT_HINT}</p>
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}

export default AreaPanel;
