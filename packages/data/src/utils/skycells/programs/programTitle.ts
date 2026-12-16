import type { ProgramTitle } from '../../../@types/programs/ProgramTitle';
import { CAR_PREFIX, EN_DASH, MOJIBAKE_DASH, TITLE_PLACEHOLDER } from './programs.constants';

/** The program's real title (the first that is not the placeholder), repaired, single-spaced and split from its CAR number. */
export function programTitle(titles: readonly string[]): ProgramTitle {
    const raw = (titles.find((t) => t !== TITLE_PLACEHOLDER) ?? titles[0] ?? '').trim();
    const repaired = raw.replaceAll(MOJIBAKE_DASH, EN_DASH).replace(/\s+/g, ' ');
    const match = CAR_PREFIX.exec(repaired);
    return match
        ? { title: repaired.slice(match[0].length), car: `CAR-${match[1]}` }
        : { title: repaired, car: null };
}
