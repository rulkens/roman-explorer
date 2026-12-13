/** The composite pair at one texel: `rgba` the rgba16float target, `softness` the r16float one; `pair` the two
 * textures and `luminance` the luminance target (TEXTURE_BINDING), for a resolve to read. */
export type CompositeTexel = {
    rgba: number[];
    softness: number;
    pair: GPUTexture[];
    luminance: GPUTexture;
};
