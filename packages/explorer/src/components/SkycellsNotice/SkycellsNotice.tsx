import cx from 'classnames';
import type { ReactNode } from 'react';
import type { SkycellsState } from '../../store/skycells/skycellsSlice';
import { LOADING_TEXT } from './SkycellsNotice.constants';
import styles from './SkycellsNotice.module.css';

export type SkycellsNoticeProps = {
    readonly status: SkycellsState['status'];
    readonly error: string | null;
};

function SkycellsNotice({ status, error }: SkycellsNoticeProps): ReactNode {
    // tooWide is the normal zoomed-out state: the coverage layer already shows it, so no notice.
    if (status === 'idle' || status === 'ready' || status === 'tooWide') return null;
    const failed = status === 'error';
    return (
        <p className={cx(styles.root, failed && styles.error)} role={failed ? 'alert' : 'status'}>
            {failed ? error : LOADING_TEXT}
        </p>
    );
}

export default SkycellsNotice;
