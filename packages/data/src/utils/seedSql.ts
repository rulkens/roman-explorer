import type { Skycell } from '../@types/skycells/Skycell';
import { INSERT_BATCH } from './seedSql.constants';
import { skycellHp } from './skycellHp';

const quote = (text: string) => `'${text.replaceAll("'", "''")}'`;

function inserts(table: string, columns: string, rows: string[]): string[] {
    const statements: string[] = [];
    for (let i = 0; i < rows.length; i += INSERT_BATCH) {
        statements.push(
            `INSERT INTO ${table} (${columns}) VALUES\n${rows.slice(i, i + INSERT_BATCH).join(',\n')};`,
        );
    }
    return statements;
}

/** SQL that replaces the index tables' contents; must match packages/api/migrations/0001_skycells.sql. */
export function seedSql(skycells: Skycell[]): string {
    const programs = new Map<number, string>();
    const cells: string[] = [];
    const links: string[] = [];
    const coadds: string[] = [];
    for (const cell of skycells) {
        cells.push(
            `(${quote(cell.name)}, ${skycellHp(cell.corners)}, ${quote(JSON.stringify(cell.corners))})`,
        );
        for (const p of cell.programs) {
            programs.set(p.id, p.title);
            links.push(`(${quote(cell.name)}, ${p.id})`);
        }
        for (const f of cell.filters) {
            coadds.push(
                `(${quote(cell.name)}, ${quote(f.filter)}, ${quote(f.fileSetName)}, ${f.program}, ${f.exposureTime})`,
            );
        }
    }
    const programRows = [...programs].map(([id, title]) => `(${id}, ${quote(title)})`);
    return (
        [
            ...['coadd', 'skycell_program', 'program', 'skycell'].map((t) => `DELETE FROM ${t};`),
            ...inserts('skycell', 'name, hp, corners', cells),
            ...inserts('program', 'id, title', programRows),
            ...inserts('skycell_program', 'skycell, program', links),
            ...inserts('coadd', 'skycell, filter, file_set_name, program, exposure_time', coadds),
        ].join('\n') + '\n'
    );
}
