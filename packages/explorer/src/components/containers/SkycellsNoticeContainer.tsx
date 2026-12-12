import type { ReactNode } from 'react';
import { useAppSelector } from '../../store/hooks';
import { noticeFor } from '../../utils/skycells/noticeFor';
import SkycellsNotice from '../SkycellsNotice/SkycellsNotice';

function SkycellsNoticeContainer(): ReactNode {
    const { status, error } = noticeFor(useAppSelector((state) => state.skycells));
    return <SkycellsNotice status={status} error={error} />;
}

export default SkycellsNoticeContainer;
