import { THUMB_SIZE_PX } from '../../../links.constants';
import { thumbUrl } from '../../../utils/links/thumbUrl';
import styles from './FieldThumb.module.css';

/**
 * MAST's quick-look of the coadd that stands for a field, loaded from MAST's bucket when it scrolls
 * near. `fileSetName` null (no coadd to show) draws a labelled empty box of the same size.
 */
export type FieldThumbProps = { program: number; fileSetName: string | null; label: string };

function FieldThumb({ program, fileSetName, label }: FieldThumbProps) {
    if (fileSetName === null) return <span className={styles.empty}>No preview</span>;
    return (
        <img
            className={styles.root}
            src={thumbUrl(program, fileSetName)}
            width={THUMB_SIZE_PX}
            height={THUMB_SIZE_PX}
            loading="lazy"
            decoding="async"
            alt={label}
        />
    );
}

export default FieldThumb;
