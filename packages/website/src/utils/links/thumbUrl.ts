import { THUMB_BASE_URL, THUMB_SUFFIX } from '../../links.constants';

/** MAST's quick-look PNG of one coadd, on its public bucket. */
export function thumbUrl(program: number, fileSetName: string): string {
    return `${THUMB_BASE_URL}${program}/L3/${fileSetName}${THUMB_SUFFIX}`;
}
