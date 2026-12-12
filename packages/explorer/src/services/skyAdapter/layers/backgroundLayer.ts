import type { AladinInstance } from 'aladin-lite';

/** The base survey. Hidden by opacity: swapping the survey out would reload its tiles on return. */
export function createBackgroundLayer(aladin: AladinInstance): (visible: boolean) => void {
    return (visible) => aladin.getBaseImageLayer().setOpacity(visible ? 1 : 0);
}
