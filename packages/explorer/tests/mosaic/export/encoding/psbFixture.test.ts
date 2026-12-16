import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { ExportPlan } from '../../../../src/@types/mosaic/export/ExportPlan';
import { psbEncoder } from '../../../../src/utils/mosaic/export/encoding/psb/psbEncoder';
import { assemble } from './assemble';
import { readPsb } from './psbReader';

const PLAN: ExportPlan = {
    format: 'psb',
    level: 0,
    baseName: 'tiny16',
    frame: { centre: [10, 0], fovDeg: 0.01, rotationDeg: 0, size: [4, 2], dpr: 1 },
    stages: [{ kind: 'filter', filter: 'F158' }, { kind: 'composite' }],
    tilePx: 2,
};

/** Per-record blocks Photoshop writes and we leave out: each holds its default or Photoshop's own bookkeeping. */
const IGNORED_BLOCKS = {
    lyid: 'layer id: Photoshop numbers layers itself',
    clbl: 'blend clipped layers as a group: the default, on',
    infx: 'blend interior effects as a group: the default, off',
    knko: 'knockout: the default, none',
    lspf: 'lock flags: the default, unlocked',
    lclr: 'sheet colour: a Layers panel label',
    shmd: 'metadata: when each layer was last edited',
    fxrp: 'layer effects reference point: (0, 0)',
};
/** Global blocks Photoshop writes after `Lr16` and we leave out. */
const IGNORED_GLOBAL_BLOCKS = {
    LMsk: "user mask display options: Photoshop's defaults",
    Pat2: 'patterns: empty',
    'CAI ': 'content credentials: provenance of an edit in Photoshop',
    OCIO: 'OpenColorIO settings: unused without OCIO colour management',
    GenI: 'generative fill info: none here',
    FMsk: "filter mask display options: Photoshop's defaults",
    cinf: "compositor info: Photoshop's own version",
};

describe('psbEncoder against a file Photoshop saved', () => {
    // tiny16.psb, saved by Photoshop (owner): 4 × 2 px, 16-bit RGB, Large Document Format. Bottom to top `F158`
    // (pixels, Screen), a fill of (255, 128, 0) named `Fill` clipped to it (Multiply), `composite` (pixels, hidden).
    // Photoshop zips its pixel layers' channels (compression 3); ours are raw, −1 PackBits (1), so their
    // compressions and lengths are not compared, only the fill's.
    const photoshop = () =>
        readPsb(new Uint8Array(readFileSync(new URL('fixtures/tiny16.psb', import.meta.url))));
    // Ours for the same stack. Photoshop stored the picked 128 as 127.998046875 (32767.5 / 256).
    const ours = () =>
        readPsb(
            assemble(psbEncoder(PLAN, [{ filter: 'F158', rgb: [1, 127.998046875 / 255, 0] }]), []),
        );
    type Layer = ReturnType<typeof readPsb>['layers'][number];
    // Ignored: the fill's user mask (−2 channel and mask data). Photoshop adds a white one to a new fill only while
    // "Add Default Masks on Fill Layers" is on; with it off, it writes none, as we do.
    const theirs = () =>
        photoshop().layers.map((l) => ({
            ...l,
            channels: l.channels.filter((c) => c.id !== -2),
            mask: l.mask.subarray(0, 0),
        }));
    const shape = (l: Layer) => ({
        ids: l.channels.map((c) => c.id),
        record: [l.signature, l.blend, l.opacity, l.clipping, l.flags],
        mask: l.mask.length,
        ranges: [...l.ranges],
        blocks: [...l.blocks.keys()].filter((key) => !(key in IGNORED_BLOCKS)),
    });

    it("psb: every layer record has Photoshop's channels, flags, mask, blending ranges and blocks", () => {
        expect(ours().layers.map(shape)).toEqual(theirs().map(shape));
    });

    it("psb: the fill layer's record and SoCo block match Photoshop's", () => {
        // Not compared: the name (the owner's `Fill`, ours `F158 hue`).
        const fill = ({ rect, channels, blocks }: Layer) => ({
            rect,
            lengths: channels.map((c) => c.length),
            soCo: blocks.get('SoCo'),
        });
        expect(fill(ours().layers[1])).toEqual(fill(theirs()[1]));
        expect(ours().compressions[1]).toEqual(photoshop().compressions[1].slice(0, 4)); // past −2, ignored
    });

    it('psb: the Lr16 block sits where Photoshop puts it', () => {
        // From the layer-and-mask section's start: layer info 0, global mask 0, then `8BIM` `Lr16`, its payload
        // 36 B in. Its length leaves out the pad to 4 (Photoshop's is odd, 1381; ours needs none): the data ends at
        // the length, and the next block, or the section's end, sits at the length rounded up.
        const section = (psb: ReturnType<typeof readPsb>) => ({
            head: [psb.layerInfo, psb.globalMask, psb.lr16.signature, psb.lr16.key],
            payload: psb.lr16.at - (34 + psb.resources),
            dataEnd: psb.lr16End - psb.lr16.at - psb.lr16.length,
        });
        const [ps, mine] = [photoshop(), ours()];
        expect(section(mine)).toEqual(section(ps));
        expect([section(mine).payload, ps.lr16.length]).toEqual([36, 1381]);
        expect(ps.after).toEqual(Object.keys(IGNORED_GLOBAL_BLOCKS));
        expect(mine.after).toEqual([]);
    });
});
