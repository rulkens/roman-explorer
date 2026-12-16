import type { ExportEstimate } from '../../../../@types/mosaic/export/estimate/ExportEstimate';
import type { ExportProblem } from '../../../../@types/mosaic/export/ExportProblem';
import { FILE_SIZE_CAP } from '../encoding/encoding.constants';
import { EXPORT_MAX_EDGE_PX } from '../export.constants';
import { FILE_FIX, FORMAT_NOUN, FRAME_FIX } from './exportView.constants';
import { formatBytes } from './formatBytes';
import { formatCount } from './formatCount';

const TEXT: Record<ExportProblem, (estimate: ExportEstimate) => string> = {
    fileTooLarge: ({ plan, files }) => {
        const largest = files.reduce((big, file) => (file.size > big.size ? file : big));
        const { format } = plan;
        return `${largest.name} would be ${formatBytes(largest.size)}; ${FORMAT_NOUN[format]} holds ${formatBytes(FILE_SIZE_CAP[format])}. ${FILE_FIX[format]}`;
    },
    frameTooLarge: ({ plan }) =>
        `The picture would be ${formatCount(Math.max(...plan.frame.size))} px across; the limit is ${formatCount(EXPORT_MAX_EDGE_PX)} px. ${FRAME_FIX}`,
};

/** What is too big and what to change, for the problem the estimate carries. */
export function exportProblemText(problem: ExportProblem, estimate: ExportEstimate): string {
    return TEXT[problem](estimate);
}
