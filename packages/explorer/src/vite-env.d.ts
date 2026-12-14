/// <reference types="vite/client" />

// TypeScript's lib.dom ships the WebGPU interfaces but not these four flag namespaces, which every WebGPU
// browser defines as globals; declared here instead of adding @webgpu/types. tools/tsconfig includes this file.
declare const GPUBufferUsage: {
    readonly MAP_READ: number;
    readonly COPY_SRC: number;
    readonly COPY_DST: number;
    readonly INDEX: number;
    readonly VERTEX: number;
    readonly UNIFORM: number;
    readonly STORAGE: number;
    readonly QUERY_RESOLVE: number;
};
declare const GPUTextureUsage: {
    readonly COPY_SRC: number;
    readonly COPY_DST: number;
    readonly TEXTURE_BINDING: number;
    readonly RENDER_ATTACHMENT: number;
};
declare const GPUShaderStage: {
    readonly VERTEX: number;
    readonly FRAGMENT: number;
    readonly COMPUTE: number;
};
declare const GPUMapMode: { readonly READ: number };

// A `.wesl` module linked by tools/vite/weslStaticPlugin into one flat WGSL string.
declare module '*.wesl?static' {
    const wgsl: string;
    export default wgsl;
}
