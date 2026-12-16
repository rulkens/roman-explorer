import type { ReactNode } from 'react';
import CollapsibleSection from '@roman-explorer/shared/components/common/CollapsibleSection/CollapsibleSection';
import Slider from '@roman-explorer/shared/components/common/Slider/Slider';
import ToggleRow from '@roman-explorer/shared/components/common/ToggleRow/ToggleRow';
import type { LayerId } from '../../../@types/layers/LayerId';
import type { SnapshotStatus } from '../../../@types/store/snapshot/SnapshotStatus';
import Panel from '../../common/Panel/Panel';
import PanelContent from '../../common/Panel/PanelContent/PanelContent';
import PanelHeader from '../../common/Panel/PanelHeader/PanelHeader';
import PanelSection from '../../common/Panel/PanelSection/PanelSection';
import { DEBUG_TITLE, LAYERS_HEADING, MOSAIC_OPACITY_LABEL } from './DebugToolbar.constants';
import SnapshotButton from './SnapshotButton/SnapshotButton';
import styles from './DebugToolbar.module.css';

/**
 * Props of the debug toolbar: one toggle row per sky layer, then the mosaic's opacity over them (0–1).
 * `layers` come in LAYERS order, each with its current visibility. `snapshot` is null where no dev server can write
 * one, which hides the snapshot button.
 */
export type DebugToolbarProps = {
    readonly layers: readonly { id: LayerId; label: string; visible: boolean }[];
    readonly onToggleLayer: (id: LayerId) => void;
    readonly mosaicOpacity: number;
    readonly onMosaicOpacity: (opacity: number) => void;
    readonly snapshot: SnapshotStatus | null;
    readonly onSnapshot: () => void;
};

function DebugToolbar({
    layers,
    onToggleLayer,
    mosaicOpacity,
    onMosaicOpacity,
    snapshot,
    onSnapshot,
}: DebugToolbarProps): ReactNode {
    return (
        <Panel className={styles.root} as="aside">
            <PanelHeader title={DEBUG_TITLE} />
            <PanelContent>
                <PanelSection>
                    <CollapsibleSection title={LAYERS_HEADING} defaultOpen>
                        {layers.map(({ id, label, visible }) => (
                            <ToggleRow
                                key={id}
                                label={label}
                                checked={visible}
                                onChange={() => onToggleLayer(id)}
                            />
                        ))}
                        <Slider
                            label={MOSAIC_OPACITY_LABEL}
                            value={mosaicOpacity}
                            onChange={onMosaicOpacity}
                        />
                    </CollapsibleSection>
                </PanelSection>
                {snapshot && (
                    <PanelSection>
                        <SnapshotButton status={snapshot} onSnapshot={onSnapshot} />
                    </PanelSection>
                )}
            </PanelContent>
        </Panel>
    );
}

export default DebugToolbar;
