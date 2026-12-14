import type { ReactNode } from 'react';
import { useAppSelector } from '../../store/@global/hooks';
import { noticeFor } from '../../utils/skycells/noticeFor';
import SkycellsNotice from '../SkycellsNotice/SkycellsNotice';
import { selectSkycells } from '../../store/skycells/selectors';

function SkycellsNoticeContainer(): ReactNode {
    const { status, error } = noticeFor(useAppSelector(selectSkycells));
    return <SkycellsNotice status={status} error={error} />;
}

export default SkycellsNoticeContainer;
