/**
 * What the app knows about the Aladin sky view.
 * `ready`: Aladin is up and its adapter is in the saga context.
 * `hovered`: the name of the skycell under the pointer, null when none.
 * `viewSettled`: the view stopped moving and its skycells are in.
 * `coverageLoaded`: the coverage layer is drawn.
 */
export type SkyState = {
    ready: boolean;
    hovered: string | null;
    viewSettled: boolean;
    coverageLoaded: boolean;
};
