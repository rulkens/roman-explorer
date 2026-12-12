/** Splits `r01020_p_v..._142p27x59y40_f158` into its skycell and uppercased filter. */
export function parseFileSetName(fileSetName: string): { skycell: string; filter: string } {
    const fields = fileSetName.split('_');
    return { skycell: fields[3], filter: fields[fields.length - 1].toUpperCase() };
}
