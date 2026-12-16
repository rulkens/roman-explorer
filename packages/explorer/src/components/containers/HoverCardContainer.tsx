import type { ReactNode } from 'react';
import { useAppSelector, useSkycellCache } from '../../store/@global/hooks';
import { mixFor } from '../../utils/color/mixFor';
import { coverageByFilter } from '../../utils/selection/coverageByFilter';
import HoverCard from '../HoverCard/HoverCard';
import { selectMix } from '../../store/processingRecipe/selectors/selectMix';
import { selectHovered } from '../../store/sky/selectors';

function HoverCardContainer(): ReactNode {
    const hovered = useAppSelector(selectHovered);
    const processingRecipeMix = useAppSelector(selectMix);
    const cache = useSkycellCache();
    const skycell = hovered ? (cache.byName.get(hovered) ?? null) : null;
    // The mix this skycell would be coloured with on its own, as the area panel resolves it.
    const mix = skycell ? mixFor(coverageByFilter([skycell]), processingRecipeMix) : [];
    return <HoverCard skycell={skycell} mix={mix} />;
}

export default HoverCardContainer;
