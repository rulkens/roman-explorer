import type { ReactNode } from 'react';
import { useAppSelector, useSkycellCache } from '../../store/hooks';
import HoverCard from '../HoverCard/HoverCard';

function HoverCardContainer(): ReactNode {
    const hovered = useAppSelector((state) => state.sky.hovered);
    const cache = useSkycellCache();
    const skycell = hovered ? (cache.byName.get(hovered) ?? null) : null;
    return <HoverCard skycell={skycell} />;
}

export default HoverCardContainer;
