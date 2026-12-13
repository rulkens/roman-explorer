import { sortFloats } from '@roman-explorer/data/utils/noise/sortFloats';
import type { GreyImage } from '../../@types/overlay/GreyImage';
import { noDataMask } from './noDataMask';
import { PREVIEW_VALUE_MAX } from './mosaic.constants';
import { previewValue } from './previewValue';

/** A decoded MAST preview as the overlay's grey texture: its stretched value 0-1, NaN where it has no data. */
export function previewGrey(image: ImageData): GreyImage {
    const { width, height, data } = image;
    const mask = noDataMask(image);
    const grey = new Float32Array(width * height);
    let count = 0;
    for (let p = 0; p < grey.length; p++) {
        if (mask[p]) grey[p] = NaN;
        else {
            grey[p] =
                previewValue(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) / PREVIEW_VALUE_MAX;
            count++;
        }
    }
    // NaN sorts last, so the values with data are the first `count`; a preview with none draws nothing.
    const sorted = sortFloats(grey);
    const mid = count >> 1;
    const sky = count === 0 ? 0 : count % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
    return { width, height, data: grey, sky };
}
