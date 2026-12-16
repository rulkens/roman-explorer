import type { ProgramField } from '@roman-explorer/data/@types/programs/ProgramField';
import { formatArea } from '../../../utils/format/formatArea';
import { formatCentre } from '../../../utils/format/formatCentre';
import { explorerHref } from '../../../utils/links/explorerHref';
import { parseFileSetName } from '@roman-explorer/data/utils/skycells/parseFileSetName';
import FilterChips from '../../shared/FilterChips/FilterChips';
import FieldFootprint from '../FieldFootprint/FieldFootprint';
import FieldThumb from '../FieldThumb/FieldThumb';
import styles from './FieldsTable.module.css';

/**
 * A program's fields, largest first: footprint, MAST preview, centre, size and filters, and a link
 * that opens the explorer framed on the field. On a phone each row folds into a block.
 */
export type FieldsTableProps = { program: number; fields: readonly ProgramField[] };

function FieldsTable({ program, fields }: FieldsTableProps) {
    return (
        <table className={styles.root}>
            <thead className={styles.head}>
                <tr>
                    <th scope="col" className={styles.column}>
                        Footprint
                    </th>
                    <th scope="col" className={styles.column}>
                        Preview
                    </th>
                    <th scope="col" className={styles.column}>
                        Centre
                    </th>
                    <th scope="col" className={styles.column}>
                        Skycells
                    </th>
                    <th scope="col" className={styles.column}>
                        Area
                    </th>
                    <th scope="col" className={styles.column}>
                        Filters
                    </th>
                    <th scope="col" className={styles.column}>
                        <span className={styles.hidden}>Explorer link</span>
                    </th>
                </tr>
            </thead>
            <tbody>
                {fields.map((field, i) => {
                    const name = `Field ${i + 1}`;
                    const thumb = field.thumb === null ? null : parseFileSetName(field.thumb);
                    return (
                        <tr key={field.centre.join()} className={styles.row}>
                            <td className={styles.figure}>
                                <FieldFootprint
                                    footprint={field.footprint}
                                    label={`${name} footprint, ${field.skycells} skycells`}
                                />
                            </td>
                            <td className={styles.figure}>
                                <FieldThumb
                                    program={program}
                                    fileSetName={field.thumb}
                                    label={
                                        thumb === null
                                            ? ''
                                            : `MAST preview of skycell ${thumb.skycell} in ${thumb.filter}`
                                    }
                                />
                            </td>
                            <td className={styles.centre}>
                                <span className={styles.name}>{name}</span>
                                {formatCentre(field.centre)}
                            </td>
                            <td className={styles.number} data-label="Skycells">
                                {field.skycells.toLocaleString('en-GB')}
                            </td>
                            <td className={styles.number} data-label="Area">
                                {formatArea(field.areaDeg2)}
                            </td>
                            <td className={styles.filters}>
                                <FilterChips elements={field.filters} label={`${name} filters`} />
                            </td>
                            <td className={styles.action}>
                                <a className={styles.open} href={explorerHref(field)}>
                                    Open {name.toLowerCase()} in the explorer
                                </a>
                            </td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}

export default FieldsTable;
