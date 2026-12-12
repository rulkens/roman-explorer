import { FILE_SET_SKYCELL_FIELD } from '../skycells.constants';

/** Splits `r01020_p_v..._142p27x59y40_f158` into its skycell and uppercased filter. */
export function parseFileSetName(fileSetName: string): { skycell: string; filter: string } {
    const fields = fileSetName.split('_');
    return {
        skycell: fields[FILE_SET_SKYCELL_FIELD],
        filter: fields[fields.length - 1].toUpperCase(),
    };
}
