import type { Page } from 'playwright';
import { SOFTWARE_RENDERER } from './shot.constants';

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
