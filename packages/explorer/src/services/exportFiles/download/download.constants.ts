import type { ExportFormat } from '../../../@types/mosaic/export/ExportFormat';
import { PSB_EXTENSION } from '../../../utils/mosaic/export/encoding/psb/psb.constants';
import type { DownloadContainer } from '../@types/DownloadContainer';
import type { DownloadFile } from '../@types/DownloadFile';
import { plainContainer } from './plainContainer';
import { zipContainer } from './zipContainer';

/** The folder of the origin's private file system that holds the copy being handed over. */
export const EXPORTS_FOLDER = 'exports';

/** Per format, the download's extension and how its files sit in it: a TIFF set zips, a PSB is itself. */
export const DOWNLOAD_AS: Record<
    ExportFormat,
    { extension: string; container: (file: DownloadFile, modified: Date) => DownloadContainer }
> = {
    tiffSet: { extension: '.zip', container: zipContainer },
    psb: { extension: PSB_EXTENSION, container: plainContainer },
};
