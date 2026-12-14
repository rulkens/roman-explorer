import type { ObservationsFile } from '../../../@types/gains/ObservationsFile';
import type { PairObservations } from '../../../@types/gains/PairObservations';

/**
 * Reads an observations file (`measure-gains` writes it): a constants line, then one line per pair.
 * An unparseable last line (a write cut short by a kill) is ignored; any other bad line throws.
 */
export function parseObservations(text: string): ObservationsFile {
    const [head, ...lines] = text.split('\n').filter((line) => line.trim());
    if (head === undefined) throw new Error('gains: an empty observations file');
    const { constants } = JSON.parse(head);
    if (constants === undefined) throw new Error('gains: the first line holds no constants');
    return {
        constants: JSON.stringify(constants),
        pairs: lines.flatMap((line, i) => {
            try {
                return [JSON.parse(line) as PairObservations];
            } catch (error) {
                if (i === lines.length - 1) return [];
                throw error;
            }
        }),
    };
}
