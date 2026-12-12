import { PREVIEW_BASE_URL } from './mosaic.constants';

/** MAST's quick-look PNG for one L3 file set (CORS open, so the browser can fetch it). */
export function previewUrl(program: number, fileSetName: string): string {
    return `${PREVIEW_BASE_URL}/${program}/L3/${fileSetName}_preview.png`;
}
