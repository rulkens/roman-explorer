import type { AladinInstance } from 'aladin-lite';
import { viewRadius } from '../../utils/sky/viewRadius';

/** Reports the live view (centre and radius, degrees) on every zoom or pan. */
export function watchView(
    aladin: AladinInstance,
    host: HTMLElement,
    initialFovDeg: number,
    onView: (centre: [number, number], radius: number) => void,
): void {
    let fovDeg = initialFovDeg;
    const report = () => {
        const aspect = host.clientHeight / host.clientWidth;
        onView(aladin.getRaDec(), viewRadius(fovDeg, aspect));
    };
    aladin.on('zoomChanged', (fov) => {
        fovDeg = fov;
        report();
    });
    aladin.on('positionChanged', report);
}
