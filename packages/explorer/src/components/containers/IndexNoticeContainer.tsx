import type { ReactNode } from 'react';
import { useAppSelector } from '../../store/hooks';
import IndexNotice from '../IndexNotice/IndexNotice';

function IndexNoticeContainer(): ReactNode {
    const { status, error } = useAppSelector((state) => state.skycells);
    return <IndexNotice status={status} error={error} />;
}

export default IndexNoticeContainer;
