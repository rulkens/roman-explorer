import type { ReactNode } from 'react';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { MosaicState } from '../../@types/mosaic/MosaicState';
import type { Rgb } from '../../@types/color/Rgb';
import type { FetchStatus } from '../../@types/skycells/FetchStatus';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { areaMessageKind } from '../../utils/selection/areaMessageKind';
import { SELECT_HINT } from '../shared/selectHint.constants';
import {
    AREA_MESSAGES,
    CLOSE_LABEL,
    EXPOSURE_UNIT,
    NO_SELECTION_HEADING,
    PANEL_LABEL,
    programsText,
    skycellsHeading,
} from './AreaPanel.constants';
import styles from './AreaPanel.module.css';
import ChannelPicker from './ChannelPicker/ChannelPicker';
import CoverageLine from './CoverageLine/CoverageLine';
import MosaicStatus from './MosaicStatus/MosaicStatus';
import OpacitySlider from './OpacitySlider/OpacitySlider';

export type AreaPanelProps = {
    readonly areaStatus: FetchStatus;
    readonly skycellCount: number;
    readonly coverage: FilterCoverage[];
    readonly programs: number[];
    readonly exposure: string;
    readonly rgb: Rgb;
    readonly opacity: number;
    readonly mosaic: MosaicState;
    readonly onChannel: (channel: keyof Rgb, filter: string) => void;
    readonly onOpacity: (opacity: number) => void;
    readonly onClose: () => void;
};

function AreaPanel({
    areaStatus,
    skycellCount,
    coverage,
    programs,
    exposure,
    rgb,
    opacity,
    mosaic,
    onChannel,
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
                    <CoverageLine coverage={coverage} skycellCount={skycellCount} />
                    <p className={styles.meta}>
                        {programs.length > 0 && programsText(programs)}
                        {exposure}
                        {EXPOSURE_UNIT}
                    </p>
                    <ChannelPicker rgb={rgb} coverage={coverage} onChannel={onChannel} />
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
