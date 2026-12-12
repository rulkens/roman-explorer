/** `viewSettled`: the view stopped moving and its skycells are in; `coverageLoaded`: the coverage layer is drawn. */
export type SkyState = {
    ready: boolean;
    hovered: string | null;
    viewSettled: boolean;
    coverageLoaded: boolean;
};
