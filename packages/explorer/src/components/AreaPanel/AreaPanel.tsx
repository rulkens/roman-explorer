import type { ReactNode } from 'react';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import type { MosaicState } from '../../@types/mosaic/MosaicState';
import type { Rgb } from '../../@types/color/Rgb';
import type { FilterCoverage } from '../../@types/selection/FilterCoverage';
import { CLOSE_LABEL, EMPTY_TEXT, TOO_WIDE_TEXT } from './AreaPanel.constants';
import styles from './AreaPanel.module.css';
import ChannelPicker from './ChannelPicker/ChannelPicker';
import CoverageLine from './CoverageLine/CoverageLine';
import MosaicStatus from './MosaicStatus/MosaicStatus';
import OpacitySlider from './OpacitySlider/OpacitySlider';

export type AreaPanelProps = {
    readonly tooWide: boolean;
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
    tooWide,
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
    const message = tooWide ? TOO_WIDE_TEXT : skycellCount === 0 ? EMPTY_TEXT : null;
    return (
        <section className={styles.root} aria-label="Selected area">
            <header className={styles.header}>
                <h2 className={styles.heading}>
                    {message
                        ? 'Selection'
                        : `${skycellCount} ${skycellCount === 1 ? 'skycell' : 'skycells'}`}
                </h2>
                <Button variant="ghost" onClick={onClose}>
                    {CLOSE_LABEL}
                </Button>
            </header>
            {message ? (
                <p className={styles.message} role="status">
                    {message}
                </p>
            ) : (
                <>
                    <CoverageLine coverage={coverage} skycellCount={skycellCount} />
                    <p className={styles.meta}>
                        {programs.length > 0 && `Program ${programs.join(', ')} · `}
                        {exposure}/filter
                    </p>
                    <ChannelPicker rgb={rgb} coverage={coverage} onChannel={onChannel} />
                    <MosaicStatus mosaic={mosaic} skycellCount={skycellCount} />
                    <OpacitySlider opacity={opacity} onChange={onOpacity} />
                </>
            )}
        </section>
    );
}

export default AreaPanel;
