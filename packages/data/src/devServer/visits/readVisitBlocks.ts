import type { VisitArray } from '../../@types/asdf/VisitArray';
import type { BuildReporter } from '../../@types/devServer/BuildReporter';
import type { RangeReader } from '../../@types/devServer/RangeReader';
import type { CoaddRef } from '../../@types/levels/CoaddRef';
import type { VisitBlocks } from '../../@types/stack/VisitBlocks';
import { parseAsdfTree } from '../../utils/asdf/parseAsdfTree';
import { parseBlockIndex } from '../../utils/asdf/parseBlockIndex';
import { CROP_PX, SOURCE_PX } from '../../utils/levels/levels.constants';
import { COADD_BASE_URL, TAIL_BYTES } from '../levels/levels.constants';

/** The coadd's head: its tree, and each wanted block's byte span, checked before any block is read. */
async function readHead(coadd: CoaddRef, reader: RangeReader, arrays: readonly VisitArray[]) {
    const { program, fileSetName } = coadd;
    const url = `${COADD_BASE_URL}/${program}/L3/${fileSetName}_coadd.asdf`;
    const size = await reader.size(url);
    const offsets = parseBlockIndex(
        await reader.read(url, Math.max(0, size - TAIL_BYTES), size - 1),
    );
    const tree = parseAsdfTree(
        new TextDecoder('latin1').decode(await reader.read(url, 0, offsets[0] - 1)),
        CROP_PX,
    );
    const [rows, cols] = tree.shape;
    if (rows !== SOURCE_PX || cols !== SOURCE_PX)
        throw new Error(`${fileSetName}: source is ${rows}x${cols}, not ${SOURCE_PX}x${SOURCE_PX}`);
    // A block runs to the next one's offset, or to the file end when it is the last (the index bytes
    // past it are cut off by the header's `usedSize`).
    const spans = arrays.map((array) => {
        const index = tree.blocks[array];
        if (offsets[index] === undefined)
            throw new Error(`${fileSetName}: the block index lists no block ${index}`);
        return { array, start: offsets[index], end: offsets[index + 1] ?? size };
    });
    return { coadd, url, tree, spans };
}

/**
 * Range-reads each visit's head, then the `arrays` blocks of every visit in turn. Heads come first so
 * `report.read`'s total is every block of every visit, and `read` counts on across them, and so a visit
 * whose shape or WCS differs from the first's throws before any block is read.
 */
export async function readVisitBlocks(
    visits: readonly CoaddRef[],
    reader: RangeReader,
    report: BuildReporter,
    arrays: readonly VisitArray[],
): Promise<VisitBlocks[]> {
    const heads = [];
    for (const coadd of visits) heads.push(await readHead(coadd, reader, arrays));
    // Stacking is per pixel, with no resampling: every visit must sit on the first one's grid.
    const [first] = heads;
    for (const { coadd, tree } of heads.slice(1)) {
        const same = (a: readonly number[], b: readonly number[]) => a.every((v, i) => v === b[i]);
        const { shape, wcs } = first.tree;
        if (
            !same(tree.shape, shape) ||
            !same(tree.wcs.crval, wcs.crval) ||
            !same(tree.wcs.crpix, wcs.crpix) ||
            !same(tree.wcs.cd, wcs.cd)
        )
            throw new Error(
                `${coadd.fileSetName}: its grid differs from ${first.coadd.fileSetName}'s; visits stack only on one grid`,
            );
    }
    const total = heads.reduce(
        (sum, { spans }) => spans.reduce((s, { start, end }) => s + end - start, sum),
        0,
    );
    let done = 0;
    report.read(0, total);
    const read: VisitBlocks[] = [];
    for (const { coadd, url, tree, spans } of heads) {
        const bytes: VisitBlocks['bytes'] = {};
        for (const { array, start, end } of spans) {
            const before = done;
            bytes[array] = await reader.read(url, start, end - 1, (n) =>
                report.read(before + n, total),
            );
            done += end - start;
        }
        read.push({ coadd, tree, bytes });
    }
    return read;
}
