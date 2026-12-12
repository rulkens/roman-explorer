import type { ReactNode } from 'react';
import { useAppSelector } from '../../store/hooks';
import SkycellsNotice from '../SkycellsNotice/SkycellsNotice';

function SkycellsNoticeContainer(): ReactNode {
    const { status, error } = useAppSelector((state) => state.skycells);
    return <SkycellsNotice status={status} error={error} />;
}

export default SkycellsNoticeContainer;
