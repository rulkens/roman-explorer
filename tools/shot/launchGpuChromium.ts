import { chromium } from 'playwright';
import type { Browser, Page } from 'playwright';
import { GPU_ARGS, SOFTWARE_RENDERER } from './shot.constants';

/** Chromium on the real GPU: new headless (`channel: 'chromium'`) with ANGLE-on-Metal flags. */
export function launchGpuChromium(): Promise<Browser> {
    return chromium.launch({ channel: 'chromium', headless: true, args: GPU_ARGS });
}

/** Logs the WebGL renderer to stderr and throws if it is a software rasteriser. */
export async function assertGpu(page: Page): Promise<void> {
    const renderer = await page.evaluate(() => {
        const gl = document.createElement('canvas').getContext('webgl2');
        const info = gl?.getExtension('WEBGL_debug_renderer_info');
        return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'no WebGL';
    });
    console.error(`shot: WebGL renderer: ${renderer}`);
    if (SOFTWARE_RENDERER.test(renderer) || renderer === 'no WebGL') {
        throw new Error(`no GPU (renderer '${renderer}'): refusing to shoot a software-drawn sky`);
    }
}
