import { MAST_SEARCH_URL, STSCI_DATASETS_URL } from '../../../links.constants';
import { formatDateRange } from '../../../utils/format/formatDateRange';
import styles from './SiteFooter.module.css';

/**
 * Where the data comes from and how fresh it is.
 * `latest` is the newest observation date in the records, `YYYY-MM-DD`.
 */
export type SiteFooterProps = { latest: string };

function SiteFooter({ latest }: SiteFooterProps) {
    return (
        <footer className={styles.root}>
            <div className={styles.wrap}>
                <p>
                    Observations up to {formatDateRange(latest, latest)}, from the{' '}
                    <a href={MAST_SEARCH_URL}>MAST Roman archive</a>. Plain-words notes from
                    STScI&rsquo;s <a href={STSCI_DATASETS_URL}>Roman Commissioning Datasets</a>.
                </p>
            </div>
        </footer>
    );
}

export default SiteFooter;
