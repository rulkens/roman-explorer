/**
 * Where a render looks, as the explorer's view link takes it.
 * `ra`, `dec`: the centre, ICRS degrees. `fovDeg`: the width's span.
 * `rotationDeg`: Aladin's angle from the view's up to north, which is AVM's Spatial.Rotation.
 */
export type PressView = { ra: number; dec: number; fovDeg: number; rotationDeg: number };
