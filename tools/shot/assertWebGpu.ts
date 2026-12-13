import type { Page } from 'playwright';
import { SOFTWARE_RENDERER } from './shot.constants';

/** Logs the page's WebGPU adapter and throws without a hardware one: a software-drawn check proves nothing. */
export async function assertWebGpu(page: Page): Promise<void> {
    const adapter = await page.evaluate(async () => {
        const a = await navigator.gpu?.requestAdapter({ powerPreference: 'high-performance' });
        if (!a) return null;
        const { vendor, architecture, device, description, isFallbackAdapter } = a.info;
        return { vendor, architecture, device, description, isFallbackAdapter };
    });
    console.log(`adapter: ${JSON.stringify(adapter)}`);
    const name = adapter && `${adapter.vendor} ${adapter.architecture} ${adapter.description}`;
    if (!adapter || adapter.isFallbackAdapter || SOFTWARE_RENDERER.test(name ?? '')) {
        throw new Error('no hardware WebGPU adapter: a software-drawn check proves nothing');
    }
}
