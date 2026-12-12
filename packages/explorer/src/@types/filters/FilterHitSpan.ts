/** The wavelength stretch (µm) in which a pointer selects `filter`. */
export type FilterHitSpan = {
    readonly filter: string;
    readonly fromUm: number;
    readonly toUm: number;
};
