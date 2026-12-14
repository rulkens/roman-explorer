import type { ReactNode } from 'react';
import type { Skycell } from '@roman-explorer/data/skycells/Skycell';
import type { MixLayer } from '@roman-explorer/shared/@types/processingRecipe/MixLayer';
import { coverageByFilter } from '../../utils/selection/coverageByFilter';
import FilterChart from '../FilterChart/FilterChart';
import Panel from '../common/Panel/Panel';
import PanelContent from '../common/Panel/PanelContent/PanelContent';
import PanelHeader from '../common/Panel/PanelHeader/PanelHeader';
import PanelSection from '../common/Panel/PanelSection/PanelSection';
import { SELECT_HINT } from '../shared/selectHint.constants';
import { HOVER_EMPTY_HINT, HOVER_TITLE } from './HoverCard.constants';
import styles from './HoverCard.module.css';

/**
 * Props of the card describing the skycell under the pointer.
 * `skycell` is null when nothing is hovered or the skycell is not in the cache yet.
 */
export type HoverCardProps = {
    readonly skycell: Skycell | null;
    /** The mix this skycell is coloured with. */
    readonly mix: MixLayer[];
};

function HoverCard({ skycell, mix }: HoverCardProps): ReactNode {
    return (
        <Panel className={styles.root}>
            <PanelHeader title={HOVER_TITLE} />
            <PanelContent>
                <PanelSection>
                    {skycell ? (
                        <>
                            <p className={styles.name}>{skycell.name}</p>
                            <FilterChart
                                coverage={coverageByFilter([skycell])}
                                skycellCount={1}
                                mix={mix}
                            />
                            <p className={styles.program}>
                                {skycell.programs.map((p) => p.title).join('; ')}
                            </p>
                        </>
                    ) : (
                        <>
                            <p className={styles.hint}>{HOVER_EMPTY_HINT}</p>
                            <div className={styles.selectHint}>
                                <p className={styles.hint}>{SELECT_HINT}</p>
                            </div>
                        </>
                    )}
                </PanelSection>
            </PanelContent>
        </Panel>
    );
}

export default HoverCard;
