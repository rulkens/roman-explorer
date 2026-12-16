/**
 * A MAST program title split for a visitor.
 * `title` has the CAR prefix, the `WFI_IMAGING` placeholder and the mis-encoded dash dealt with.
 * `car` is the commissioning activity it opened with, normalised to `CAR-916.5`, or null.
 */
export type ProgramTitle = { title: string; car: string | null };
