import type { AladinInstance } from 'aladin-lite';
import type { SkyView } from '../../@types/sky/SkyView';
import { viewRadius } from '../../utils/sky/viewRadius';

/** Reports the live view on every zoom or pan; the returned function reads it on demand. */
export function watchView(
    aladin: AladinInstance,
    host: HTMLElement,
    initialFovDeg: number,
    onView: (view: SkyView) => void,
): () => SkyView {
    let fovDeg = initialFovDeg;
    const current = (): SkyView => {
        const aspect = host.clientHeight / host.clientWidth;
        return {
            center: aladin.getRaDec(),
            radius: viewRadius(fovDeg, aspect),
            fovDeg,
            rotationDeg: aladin.getRotation(),
        };
    };
    aladin.on('zoomChanged', (fov) => {
        fovDeg = fov;
        onView(current());
    });
    aladin.on('positionChanged', () => onView(current()));
    return current;
}
