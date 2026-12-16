import type { ReactNode } from 'react';
import type { AreaMessageKind } from '../../@types/selection/AreaMessageKind';
import Panel from '../common/Panel/Panel';
import PanelContent from '../common/Panel/PanelContent/PanelContent';
import PanelFooter from '../common/Panel/PanelFooter/PanelFooter';
import PanelHeader from '../common/Panel/PanelHeader/PanelHeader';
import PanelSection from '../common/Panel/PanelSection/PanelSection';
import {
    AREA_MESSAGES,
    MIX_EMPTY_HINT,
    NO_SELECTION_HEADING,
    NO_WEBGPU_TEXT,
    selectedAreaHeading,
} from './AreaPanel.constants';
import styles from './AreaPanel.module.css';

/**
 * Props of the selected-area panel: what decides its layout, and its parts as slots, each a
 * container that reads the store itself. `kind` set means a message stands in for the parts.
 */
export type AreaPanelProps = {
    readonly kind: AreaMessageKind | null;
    readonly skycellCount: number;
    /** Without WebGPU a notice stands in for the preset select and the step editor. */
    readonly gpuMissing: boolean;
    readonly mixEmpty: boolean;
    readonly preset: ReactNode;
    readonly chart: ReactNode;
    readonly steps: ReactNode;
    /** The export disclosure, docked above the footer so it stays on screen while the content scrolls. */
    readonly exportSection: ReactNode;
    /** The mosaic's build status, in the footer so it stays on screen while the content scrolls. */
    readonly status: ReactNode;
    readonly onClose: () => void;
};

function AreaPanel({
    kind,
    skycellCount,
    gpuMissing,
    mixEmpty,
    preset,
    chart,
    steps,
    exportSection,
    status,
    onClose,
}: AreaPanelProps): ReactNode {
    return (
        <Panel className={styles.root}>
            <PanelHeader
                title={kind ? NO_SELECTION_HEADING : selectedAreaHeading(skycellCount)}
                onClose={onClose}
            />
            <PanelContent scrollable>
                {kind ? (
                    <PanelSection>
                        <p className={styles.message} role="status">
                            {AREA_MESSAGES[kind]}
                        </p>
                    </PanelSection>
                ) : (
                    <>
                        <PanelSection>
                            {!gpuMissing && preset}
                            {chart}
                            {mixEmpty && (
                                <p className={styles.message} role="status">
                                    {MIX_EMPTY_HINT}
                                </p>
                            )}
                            {gpuMissing && (
                                <p className={styles.message} role="status">
                                    {NO_WEBGPU_TEXT}
                                </p>
                            )}
                        </PanelSection>
                        {!gpuMissing && steps}
                    </>
                )}
            </PanelContent>
            {exportSection}
            {!kind && <PanelFooter>{status}</PanelFooter>}
        </Panel>
    );
}

export default AreaPanel;
