import type { CoaddRef } from '../../@types/levels/CoaddRef';
import { FILE_SET_PATTERN } from '../../devServer/levels/levels.constants';

/** The coadd a file set names: its program is the name's zero-padded `r<program>` prefix. Throws on any other name. */
export function coaddRefOf(fileSetName: string): CoaddRef {
    const match = FILE_SET_PATTERN.exec(fileSetName);
    if (!match) throw new Error(`'${fileSetName}' is not a coadd file set name`);
    return { program: Number(match[1]), fileSetName };
}
