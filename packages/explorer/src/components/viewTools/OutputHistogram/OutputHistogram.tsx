import type { ReactNode } from 'react';
import CollapsibleSection from '@roman-explorer/shared/components/common/CollapsibleSection/CollapsibleSection';
import type { ClipInspect } from '../../../@types/overlay/histogram/ClipInspect';
import type { ClipSide } from '../../../@types/overlay/histogram/ClipSide';
import type { OutputHistogram as OutputHistogramValue } from '../../../@types/overlay/histogram/OutputHistogram';
import { CLIP_SIDES } from '../../../utils/mosaic/histogram/histogram.constants';
import { clippedChannels } from '../../../utils/mosaic/histogram/clippedChannels';
import PanelContent from '../../common/Panel/PanelContent/PanelContent';
import PanelSection from '../../common/Panel/PanelSection/PanelSection';
import ClipToggle from './ClipToggle/ClipToggle';
import HistogramChart from './HistogramChart/HistogramChart';
import { HISTOGRAM_EMPTY, HISTOGRAM_TITLE } from './OutputHistogram.constants';
import styles from './OutputHistogram.module.css';

/**
 * Props of the output histogram panel: the latest histogram and the clip overlay's pins.
 */
export type OutputHistogramProps = {
    readonly histogram: OutputHistogramValue;
    readonly clipInspect: ClipInspect;
    readonly onToggleClip: (side: ClipSide) => void;
    readonly onPreviewClip: (side: ClipSide | null) => void;
};

function OutputHistogram({
    histogram,
    clipInspect,
    onToggleClip,
    onPreviewClip,
}: OutputHistogramProps): ReactNode {
    const empty = histogram.total === 0;
    return (
        <section className={styles.root} aria-label={HISTOGRAM_TITLE}>
            <PanelContent>
                <PanelSection>
                    <CollapsibleSection title={HISTOGRAM_TITLE} defaultOpen>
                        <div className={styles.body}>
                            <div className={styles.toggles}>
                                {CLIP_SIDES.map((side) => (
                                    <ClipToggle
                                        key={side}
                                        side={side}
                                        channels={clippedChannels(histogram, side)}
                                        share={histogram.clip[side]}
                                        pressed={clipInspect[side]}
                                        disabled={empty}
                                        onToggle={() => onToggleClip(side)}
                                        onPreview={(on) => onPreviewClip(on ? side : null)}
                                    />
                                ))}
                            </div>
                            <div className={styles.chart}>
                                {empty ? (
                                    <p className={styles.empty} role="status">
                                        {HISTOGRAM_EMPTY}
                                    </p>
                                ) : (
                                    <HistogramChart histogram={histogram} />
                                )}
                            </div>
                        </div>
                    </CollapsibleSection>
                </PanelSection>
            </PanelContent>
        </section>
    );
}

export default OutputHistogram;
