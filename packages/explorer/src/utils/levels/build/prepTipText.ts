import type { PrepStageProgress } from '../../../@types/levels/build/PrepStageProgress';
import { BYTES_PER_MB } from '@roman-explorer/data/devServer/levels.constants';
import {
    MB_WHOLE_FROM,
    PREP_TIP_COADDS,
    PREP_TIP_FAILED,
    PREP_TIP_MB,
    PREP_TIP_OF,
    PREP_TIP_SEPARATOR,
    PREP_TIP_SO_FAR,
    PREP_TIP_WAITING,
} from './prepTipText.constants';

function megabytes(bytes: number): string {
    const mb = Math.round((bytes / BYTES_PER_MB) * 10) / 10;
    return mb < MB_WHOLE_FROM ? mb.toFixed(1) : String(Math.round(mb));
}

/** A Prepare ring's tip: bytes for Source (known part only until every size is), coadds for each step. */
export function prepTipText(p: PrepStageProgress): string {
    const parts: string[] = [];
    if (p.stage === 'source' && p.read > 0) {
        const read = megabytes(p.read);
        parts.push(
            p.sizesKnown
                ? `${read} ${PREP_TIP_OF} ${megabytes(p.total)} ${PREP_TIP_MB}`
                : `${read} ${PREP_TIP_MB} ${PREP_TIP_SO_FAR}`,
        );
    } else if (p.status === 'pending' && p.coaddsPast === 0) {
        parts.push(PREP_TIP_WAITING);
    }
    parts.push(`${p.coaddsPast} ${PREP_TIP_OF} ${p.coaddsTotal} ${PREP_TIP_COADDS}`);
    if (p.coaddsFailed > 0) parts.push(`${p.coaddsFailed} ${PREP_TIP_FAILED}: ${p.reason}`);
    return parts.join(PREP_TIP_SEPARATOR);
}
