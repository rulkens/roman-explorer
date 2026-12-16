import type { CSSProperties, ReactNode } from 'react';
import { filterCountColor } from '../../../utils/skycells/filterCountColor';
import Panel from '../../common/Panel/Panel';
import PanelContent from '../../common/Panel/PanelContent/PanelContent';
import PanelHeader from '../../common/Panel/PanelHeader/PanelHeader';
import PanelSection from '../../common/Panel/PanelSection/PanelSection';
import { LEGEND_COUNTS, LEGEND_TITLE } from './FilterCountLegend.constants';
import styles from './FilterCountLegend.module.css';

function FilterCountLegend(): ReactNode {
    return (
        <Panel className={styles.root}>
            <PanelHeader title={LEGEND_TITLE} />
            <PanelContent>
                <PanelSection>
                    <ol className={styles.ramp}>
                        {LEGEND_COUNTS.map((count) => (
                            <li key={count} className={styles.step}>
                                <span
                                    className={styles.swatch}
                                    style={{ '--swatch': filterCountColor(count) } as CSSProperties}
                                />
                                <span className={styles.count}>{count}</span>
                            </li>
                        ))}
                    </ol>
                </PanelSection>
            </PanelContent>
        </Panel>
    );
}

export default FilterCountLegend;
