/** `display`: the 32 B row both passes bind; `layers`: one Layer record per draw, 256 B apart (overlayShaders.constants). */
export type PackedDisplay = {
    display: Float32Array<ArrayBuffer>;
    layers: Float32Array<ArrayBuffer>;
};
