import type { Encoder } from '../../../../src/@types/mosaic/export/encoding/Encoder';
import type { ExportPlan } from '../../../../src/@types/mosaic/export/ExportPlan';
import { STAGE_CHANNELS } from '../../../../src/utils/mosaic/export/export.constants';

/**
 * Replays `encoder` over every band of every stage of `plan` (synthetic samples) and counts each
 * byte's writes, fixed placements included. Returns one line per file not covered exactly once;
 * an empty list is the encoder property both formats share.
 */
export function coverOnce(encoder: Encoder, plan: ExportPlan): string[] {
    const counts = new Map(encoder.files.map((f) => [f.name, new Uint8Array(f.size)]));
    const problems: string[] = [];
    const count = (file: string, offset: number, length: number) => {
        const bytes = counts.get(file);
        if (!bytes) {
            problems.push(`${file}: not in files`);
            return;
        }
        if (offset < 0 || offset + length > bytes.length)
            problems.push(`${file}: write [${offset}, ${offset + length}) past ${bytes.length}`);
        for (let i = Math.max(0, offset); i < Math.min(bytes.length, offset + length); i++)
            bytes[i]++;
    };
    for (const file of encoder.files)
        for (const { offset, bytes } of file.fixed) count(file.name, offset, bytes.length);
    const [width, height] = plan.frame.size;
    for (const stage of plan.stages)
        for (let y = 0; y < height; y += plan.tilePx) {
            const rows = Math.min(plan.tilePx, height - y);
            const channels = STAGE_CHANNELS[stage.kind];
            const data = new Uint16Array(width * rows * channels).fill(0x1234);
            const slice = { stage, y, block: { width, height: rows, channels, data } };
            for (const { file, offset, bytes } of encoder.place(slice))
                count(file, offset, bytes.length);
        }
    for (const [file, bytes] of counts) {
        const off = bytes.filter((n) => n !== 1).length;
        if (off > 0)
            problems.push(`${file}: ${off} of ${bytes.length} bytes not written exactly once`);
    }
    return problems;
}
