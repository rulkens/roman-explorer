import { chromium } from 'playwright';
import type { Browser } from 'playwright';
import { GPU_ARGS } from './shot.constants';

/** Chromium on the real GPU: new headless (`channel: 'chromium'`) with ANGLE-on-Metal flags. */
export function launchGpuChromium(): Promise<Browser> {
    return chromium.launch({ channel: 'chromium', headless: true, args: GPU_ARGS });
}
