import type { DecodedLayer } from '../../@types/mosaic/DecodedLayer';
import type { RgbaImage } from '../../@types/mosaic/RgbaImage';
import { NODATA_BYTE } from './mosaic.constants';

/**
 * Mixes grey previews into one colour image, white-balanced: per channel c,
 * out_c = Σ vᵢ·colorᵢ[c] / Σ colorᵢ[c], where vᵢ is preview i's red byte. The denominator
 * sums over every layer of the tile, not per pixel, so a layer with no data at a pixel
 * (flat white, or alpha 0) leaves its share dark; a channel no layer weights stays 0.
 * Alpha is the most opaque layer with data, 0 where none has any.
 * Interim: the float-tiles GPU mix replaces it.
 */
export function composeLayers(layers: DecodedLayer[]): RgbaImage {
    const { width, height } = layers[0].image;
    const data = new Uint8ClampedArray(width * height * 4);
    const weightSum = [0, 1, 2].map((c) => layers.reduce((sum, l) => sum + l.color[c], 0));
    for (let i = 0; i < data.length; i += 4) {
        const sum = [0, 0, 0];
        let alpha = 0;
        for (const { image, color } of layers) {
            const px = image.data;
            const noData =
                px[i] === NODATA_BYTE && px[i + 1] === NODATA_BYTE && px[i + 2] === NODATA_BYTE;
            if (noData || px[i + 3] === 0) continue;
            for (let c = 0; c < 3; c++) sum[c] += px[i] * color[c];
            alpha = Math.max(alpha, px[i + 3]);
        }
        for (let c = 0; c < 3; c++) data[i + c] = weightSum[c] ? sum[c] / weightSum[c] : 0;
        data[i + 3] = alpha;
    }
    return { width, height, data };
}
