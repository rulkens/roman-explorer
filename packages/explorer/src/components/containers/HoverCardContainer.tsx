import type { ReactNode } from 'react';
import { useAppSelector, useSkycellCache } from '../../store/hooks';
import HoverCard from '../HoverCard/HoverCard';
import { selectHovered } from '../../store/sky/selectors';

function HoverCardContainer(): ReactNode {
    const hovered = useAppSelector(selectHovered);
    const cache = useSkycellCache();
    const skycell = hovered ? (cache.byName.get(hovered) ?? null) : null;
    return <HoverCard skycell={skycell} />;
}

export default HoverCardContainer;
