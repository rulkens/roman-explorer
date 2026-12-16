import type { ProgramField } from '@roman-explorer/data/@types/programs/ProgramField';
import { formatViewHash } from '@roman-explorer/shared/utils/viewHash/formatViewHash';
import { EXPLORER_PATH } from '../../site.constants';

/** The explorer framing a field, written by the explorer's own address-bar writer. */
export function explorerHref({ centre, fovDeg }: Pick<ProgramField, 'centre' | 'fovDeg'>): string {
    return EXPLORER_PATH + formatViewHash('', { center: centre, fovDeg, rotationDeg: 0 });
}
