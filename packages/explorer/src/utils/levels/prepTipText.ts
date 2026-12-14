import type { PrepStageProgress } from '../../@types/levels/build/PrepStageProgress';
import {
    BYTES_PER_MB,
    MB_WHOLE_FROM,
    PREP_TIP_FAILED,
    PREP_TIP_MB,
    PREP_TIP_SEPARATOR,
    PREP_TIP_SO_FAR,
    PREP_TIP_WAITING,
} from './levels.constants';

function megabytes(bytes: number): string {
    const mb = bytes / BYTES_PER_MB;
    return mb < MB_WHOLE_FROM ? mb.toFixed(1) : String(Math.round(mb));
}

/** A Prepare ring's tip: bytes for Source (known part only until every size is), coadds for each step. */
export function prepTipText(p: PrepStageProgress): string {
    const coadds = `${p.coaddsPast} of ${p.coaddsTotal} coadds`;
    const parts: string[] = [];
    if (p.stage === 'source' && p.read > 0) {
        parts.push(
            p.sizesKnown
                ? `${megabytes(p.read)} of ${megabytes(p.total)} ${PREP_TIP_MB}`
                : `${megabytes(p.read)} ${PREP_TIP_MB} ${PREP_TIP_SO_FAR}`,
        );
    } else if (p.status === 'pending' && p.coaddsPast === 0) {
        parts.push(PREP_TIP_WAITING);
    }
    parts.push(coadds);
    if (p.status === 'failed') {
        parts.push(p.reason ? `${PREP_TIP_FAILED}: ${p.reason}` : PREP_TIP_FAILED);
    }
    return parts.join(PREP_TIP_SEPARATOR);
}
