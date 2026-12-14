import type { ReactNode } from 'react';
import CollapsibleSection from '@roman-explorer/shared/components/common/CollapsibleSection/CollapsibleSection';
import Slider from '@roman-explorer/shared/components/common/Slider/Slider';
import ToggleRow from '@roman-explorer/shared/components/common/ToggleRow/ToggleRow';
import type { LayerId } from '../../../@types/layers/LayerId';
import Panel from '../../common/Panel/Panel';
import PanelContent from '../../common/Panel/PanelContent/PanelContent';
import PanelHeader from '../../common/Panel/PanelHeader/PanelHeader';
import PanelSection from '../../common/Panel/PanelSection/PanelSection';
import { DEBUG_TITLE, LAYERS_HEADING, MOSAIC_OPACITY_LABEL } from './DebugToolbar.constants';
import styles from './DebugToolbar.module.css';

/**
 * Props of the debug toolbar: one toggle row per sky layer, then the mosaic's opacity over them (0–1).
 * `layers` come in LAYERS order, each with its current visibility.
 */
export type DebugToolbarProps = {
    readonly layers: readonly { id: LayerId; label: string; visible: boolean }[];
    readonly onToggleLayer: (id: LayerId) => void;
    readonly mosaicOpacity: number;
    readonly onMosaicOpacity: (opacity: number) => void;
};

function DebugToolbar({
    layers,
    onToggleLayer,
    mosaicOpacity,
    onMosaicOpacity,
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
            </PanelContent>
        </Panel>
    );
}

export default DebugToolbar;
