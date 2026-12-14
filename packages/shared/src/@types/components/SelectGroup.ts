/**
 * A labelled run of a Select's options, drawn as an `<optgroup>`.
 * Ungrouped options may sit beside groups in the same list.
 */
export type SelectGroup<T extends string> = {
    readonly label: string;
    readonly options: readonly T[];
};
