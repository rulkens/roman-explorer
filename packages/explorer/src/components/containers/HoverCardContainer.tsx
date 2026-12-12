import type { ReactNode } from 'react';
import { useAppSelector, useSkycellCache } from '../../store/hooks';
import { resolveRgb } from '../../utils/color/resolveRgb';
import { selectedFromRgb } from '../../utils/color/selectedFromRgb';
import { coverageByFilter } from '../../utils/selection/coverageByFilter';
import HoverCard from '../HoverCard/HoverCard';
import { selectOverride } from '../../store/color/selectors';
import { selectHovered } from '../../store/sky/selectors';

function HoverCardContainer(): ReactNode {
    const hovered = useAppSelector(selectHovered);
    const override = useAppSelector(selectOverride);
    const cache = useSkycellCache();
    const skycell = hovered ? (cache.byName.get(hovered) ?? null) : null;
    const coverage = skycell ? coverageByFilter([skycell]) : [];
    // The mix this skycell would be coloured with on its own, as the area panel resolves it.
    const selected = coverage.length > 0 ? selectedFromRgb(resolveRgb(coverage, override)) : [];
    return <HoverCard skycell={skycell} selected={selected} />;
}

export default HoverCardContainer;
