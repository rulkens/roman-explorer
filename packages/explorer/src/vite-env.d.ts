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

// File System Access pickers (Chromium only, so absent from lib.dom), narrowed to the options the export passes.
// `remove()` is Chromium's non-standard FileSystemHandle method (a saved file has no parent to removeEntry from); optional, as other engines lack it.
declare function showDirectoryPicker(options: {
    mode: 'readwrite';
}): Promise<FileSystemDirectoryHandle>;
declare function showSaveFilePicker(options: {
    suggestedName: string;
    types: { description: string; accept: Record<string, string[]> }[];
}): Promise<FileSystemFileHandle & { remove?(): Promise<void> }>;
