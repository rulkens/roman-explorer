import type { ReactNode } from 'react';
import type { LayerId } from '../../@types/layers/LayerId';
import { DEBUG_TITLE, LAYERS_HEADING } from './DebugToolbar.constants';
import styles from './DebugToolbar.module.css';
import LayerToggle from './LayerToggle/LayerToggle';

export type DebugToolbarProps = {
    readonly layers: readonly { id: LayerId; label: string; visible: boolean }[];
    readonly onToggleLayer: (id: LayerId) => void;
};

function DebugToolbar({ layers, onToggleLayer }: DebugToolbarProps): ReactNode {
    return (
        <aside className={styles.root} aria-label={DEBUG_TITLE}>
            <h2 className={styles.heading}>{DEBUG_TITLE}</h2>
            <section className={styles.section} aria-labelledby="debug-layers">
                <h3 id="debug-layers" className={styles.heading}>
                    {LAYERS_HEADING}
                </h3>
                <ul className={styles.layers}>
                    {layers.map(({ id, label, visible }) => (
                        <li key={id}>
                            <LayerToggle
                                label={label}
                                visible={visible}
                                onToggle={() => onToggleLayer(id)}
                            />
                        </li>
                    ))}
                </ul>
            </section>
        </aside>
    );
}

export default DebugToolbar;
