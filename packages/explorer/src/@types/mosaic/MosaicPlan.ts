/**
 * What a selection needs fetched. `urls` are the R, G, B preview URLs, `null` where the
 * skycell lacks that channel's filter; `corners` are the skycell's [ra, dec] degrees.
 */
export type MosaicPlan =
    | { status: 'capped'; count: number }
    | {
          status: 'ok';
          tiles: {
              name: string;
              corners: [number, number][];
              urls: [string | null, string | null, string | null];
          }[];
      };
