import type { CoaddRef } from '@roman-explorer/data/@types/levels/CoaddRef';
import { PREVIEW_BASE_URL } from './previewUrl.constants';

/** MAST's quick-look PNG for one L3 file set (CORS open, so the browser can fetch it). */
export function previewUrl({ program, fileSetName }: CoaddRef): string {
    return `${PREVIEW_BASE_URL}/${program}/L3/${fileSetName}_preview.png`;
}
