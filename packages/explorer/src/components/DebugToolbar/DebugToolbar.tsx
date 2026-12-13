import type { ReactNode } from 'react';
import CollapsibleSection from '@roman-explorer/shared/components/common/CollapsibleSection/CollapsibleSection';
import ToggleRow from '@roman-explorer/shared/components/common/ToggleRow/ToggleRow';
import type { LayerId } from '../../@types/layers/LayerId';
import Panel from '../common/Panel/Panel';
import PanelContent from '../common/Panel/PanelContent/PanelContent';
import PanelHeader from '../common/Panel/PanelHeader/PanelHeader';
import PanelSection from '../common/Panel/PanelSection/PanelSection';
import { DEBUG_TITLE, LAYERS_HEADING } from './DebugToolbar.constants';
import styles from './DebugToolbar.module.css';

/**
 * Props of the debug toolbar: one toggle row per sky layer.
 * `layers` come in LAYERS order, each with its current visibility.
 */
export type DebugToolbarProps = {
    readonly layers: readonly { id: LayerId; label: string; visible: boolean }[];
    readonly onToggleLayer: (id: LayerId) => void;
};

function DebugToolbar({ layers, onToggleLayer }: DebugToolbarProps): ReactNode {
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
                    </CollapsibleSection>
                </PanelSection>
            </PanelContent>
        </Panel>
    );
}

export default DebugToolbar;
