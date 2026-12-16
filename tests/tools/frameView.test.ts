import { expect, test } from 'vitest';
import { frameView } from '../../tools/pressBench/geometry/frameView';

test('a crop to the right of an image turned 90 deg lies south of its centre', () => {
    // Rotation 90: the image's up points to position angle -90 (west), so its right points south. The right half
    // of a 1000 px, 1 deg image centres 250 px right: 0.25 deg south (atan of the tangent-plane offset: -0.2499984).
    const view = frameView(
        { refSky: [10, 0], refPx: [500, 500], scaleDeg: 0.001, rotationDeg: 90 },
        [1000, 1000],
        [0.5, 0, 1, 1],
    );
    expect(view.ra).toBeCloseTo(10, 9);
    expect(view.dec).toBeCloseTo(-0.25, 5);
    expect(view.fovDeg).toBeCloseTo(0.5, 9);
    expect(view.rotationDeg).toBeCloseTo(90, 6);
});

test('north turns across a wide image: a crop east of the centre at dec 60 is rotated by the meridians converging', () => {
    // 0.25 deg east in the tangent plane is 0.5 deg of RA at dec 60; there north leans west of the image's up by
    // 0.5 x sin 60 = 0.433 deg, so the image's up sits at position angle +0.433 and the rotation is -0.433.
    const view = frameView(
        { refSky: [0, 60], refPx: [500, 500], scaleDeg: 0.001, rotationDeg: 0 },
        [1000, 1000],
        [0, 0.25, 0.5, 0.75],
    );
    expect(view.ra).toBeCloseTo(0.5, 2);
    expect(view.rotationDeg).toBeCloseTo(-0.433, 2);
});
