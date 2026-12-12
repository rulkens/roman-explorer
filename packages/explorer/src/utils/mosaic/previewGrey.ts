import type { GreyImage } from '../../@types/overlay/GreyImage';
import { noDataMask } from './noDataMask';
import { PREVIEW_VALUE_MAX } from './mosaic.constants';
import { previewValue } from './previewValue';

/** A decoded MAST preview as the overlay's grey texture: its stretched value 0-1, NaN where it has no data. */
export function previewGrey(image: ImageData): GreyImage {
    const { width, height, data } = image;
    const mask = noDataMask(image);
    const grey = new Float32Array(width * height);
    for (let p = 0; p < grey.length; p++) {
        grey[p] = mask[p]
            ? NaN
            : previewValue(data[p * 4], data[p * 4 + 1], data[p * 4 + 2]) / PREVIEW_VALUE_MAX;
    }
    return { width, height, data: grey };
}
