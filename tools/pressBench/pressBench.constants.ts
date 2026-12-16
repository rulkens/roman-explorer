import type { Vec4 } from '@roman-explorer/shared/@types/math/Vec4';
import type { PressField } from './@types/PressField';

export const USAGE =
    'usage: npm run press-bench -- --url http://[::1]:<port> [--field <id>] [--out <dir>] [--baseline write]';

/** The bench's canvas width, CSS px at dpr 1; the height follows the frame's aspect. */
export const BENCH_WIDTH_PX = 1600;
export const BENCH_DPR = 1;
export const FULL_RECT: Vec4 = [0, 0, 1, 1];

/** References download beside the shared levels cache (the main checkout's `.data-cache/`, gitignored), once
 * for every worktree: the six JPEGs are 1.4 GB, and under tools/ they would count toward the folder cap. */
export const REFS_DIR = '.data-cache/press-refs';
/** A run's default output, relative to the repo root (gitignored, like `npm run shot`'s). */
export const DEFAULT_OUT = 'shots/press-bench';
/** `{ '<field>/<frame>': score.json's metrics }`: pressBench.ts writes it, score.py reads its frame's entry. */
export const BASELINE = new URL('./baseline.json', import.meta.url).pathname;
/** `-I` keeps the cwd and user site out of the import path (the JPEGs are downloaded data); `-B` writes no
 * __pycache__ into tools/. score.py puts its own folder on the path. */
export const PYTHON = [
    'python3',
    '-I',
    '-B',
    new URL('./metrics/score.py', import.meta.url).pathname,
];

/** The page side, served by the app's Vite through `/@fs/` so it shares the app's modules. */
export const PAGE_MODULE = `/@fs${new URL('./page/benchPage.ts', import.meta.url).pathname}`;
/** Drawn: the mosaic is ready and the overlay's frame has not changed over this many polls in a row. */
export const STABLE_POLLS = 3;
export const DRAWN_POLL_MS = 3000;
/** Cold builds of a detail frame's coadds take minutes. */
export const DRAWN_TIMEOUT_MS = 900_000;

/** AVM sits in the APP1 segments ahead of the image data. */
export const XMP_SCAN_BYTES = 1 << 20;
/** JPEG start-of-frame markers (every SOFn but DHT C4, JPG C8 and DAC CC). */
export const JPEG_SOF_MARKERS = [
    0xc0, 0xc1, 0xc2, 0xc3, 0xc5, 0xc6, 0xc7, 0xc9, 0xca, 0xcb, 0xcd, 0xce, 0xcf,
];

const RELEASE = 'https://assets.science.nasa.gov/content/dam/science/missions/rst/releases/2026/12';
const ASSET = 'https://science.nasa.gov/asset/roman';
const PROCESSING = 'Alyssa Pagan (STScI), Joseph DePasquale (STScI), Robert Hurt (Caltech/IPAC)';

/**
 * The manifest: NASA/STScI's Roman first-images releases (2026-12-07), the full-size public JPEGs. The images
 * are never committed; credit lines are the release pages'. Frames: the whole image where its skycells fit the
 * mosaic's cap, plus crops about BENCH_WIDTH_PX reference px wide (compared at the JPEG's own resolution) over
 * stars, dust lanes and background. Orion's JPEG has no spatial AVM: its view was fitted once by star matching
 * against our render (README). The LMC's 1.26 GB JPEG has no AVM and the LMC no NASA preset: listed, no frames.
 */
export const PRESS_FIELDS: PressField[] = [
    {
        id: 'orion',
        title: 'Orion Nebula',
        url: `${RELEASE}/STScI-01M912197P56F57W76FA1F75HH.jpg`,
        page: `${ASSET}/orion-nebula/`,
        credit: `NASA, STScI, Caltech/IPAC; Image Processing: Joseph DePasquale (STScI), Robert Hurt (Caltech/IPAC), Alyssa Pagan (STScI), Dario Fadda (STScI), Maxime Rizzo (NASA-GSFC)`,
        sha256: '27eb40e3c71bbcd3cb7545e4c5b511878107b7df2957d293706c5ecc87d950cd',
        preset: 'orion-approx',
        // Fitted from 300 star pairs at 0.25 px (README); 1.69 deg wide, so the whole is over the skycell cap.
        view: { ra: 83.85433, dec: -5.41651, fovDeg: 1.69018, rotationDeg: -29.8903 },
        frames: [
            { name: 'centre', rect: [0.29, 0.26, 0.76, 0.71] },
            { name: 'lanes', rect: [0.42, 0.26, 0.68, 0.5] },
            { name: 'stars', rect: [0.02, 0.45, 0.27, 0.69] },
        ],
    },
    {
        id: 'fornax-a',
        title: 'Fornax A',
        url: `${RELEASE}/STScI-01M90ZZTSTZEH4SZN6SVCJZVN4.jpg`,
        page: `${ASSET}/fornax-a/`,
        credit: `NASA, STScI, Caltech/IPAC; Image Processing: ${PROCESSING}, Dario Fadda (STScI), Maxime Rizzo (NASA-GSFC)`,
        sha256: 'd553f5b4998f69224242c05937ad526152d7a6e81f521a445dab6f8cb57c7b5e',
        preset: 'nasa-fornax-a',
        view: null,
        frames: [
            { name: 'full', rect: FULL_RECT },
            { name: 'core', rect: [0.3, 0.28, 0.56, 0.56] },
            { name: 'field', rect: [0.62, 0.55, 0.86, 0.85] },
        ],
    },
    {
        id: 'carina',
        title: 'Carina Nebula Complex (NGC 3324)',
        url: `${RELEASE}/STScI-01M9127D0NP9VQR3GVYXKY7AYM.jpg`,
        page: `${ASSET}/carina-nebula-complex/`,
        credit: `NASA, STScI, Caltech/IPAC; Image Processing: Joseph DePasquale (STScI), Alyssa Pagan (STScI), Robert Hurt (Caltech/IPAC), Dario Fadda (STScI), Maxime Rizzo (NASA-GSFC)`,
        sha256: '0536665060477a7e4bd5404770ab75958365ad944278b4661224fb9d5e5e8fa3',
        preset: 'nasa-carina',
        view: null,
        frames: [{ name: 'cavity', rect: [0.4, 0.4, 0.62, 0.74] }],
    },
    {
        id: 'galactic-centre',
        title: 'Galactic Center',
        url: `${RELEASE}/STScI-01M91239P2E7R443PXVB8R7Y3H.jpg`,
        page: `${ASSET}/galactic-center/`,
        credit: `NASA, STScI, Caltech/IPAC; Image Processing: ${PROCESSING}, Dario Fadda (STScI), Maxime Rizzo (NASA-GSFC)`,
        sha256: '847e7a2973340bcfd7a2f529f114197ba0bf5f347dceac28af16896e9b2a2dd0',
        preset: 'nasa-galactic-centre',
        view: null,
        // The JPEG spans 3 deg at 3"/px: the whole is far over the skycell cap, and a crop is upsampled.
        frames: [{ name: 'lanes', rect: [0.45, 0.3, 0.65, 0.48] }],
    },
    {
        id: 'abell-3128',
        title: 'Abell 3128',
        url: `${RELEASE}/STScI-01M8YEM6DKGDVYNZAXYC0F3DBX.jpg`,
        page: `${ASSET}/abell-3128/`,
        credit: `NASA, Caltech/IPAC, STScI; Image Processing: Robert Hurt (Caltech/IPAC), Alyssa Pagan (STScI), Joseph DePasquale (STScI), Dario Fadda (STScI), Vihang Mehta (Caltech/IPAC), Maxime Rizzo (NASA-GSFC)`,
        sha256: '48c59fc2df44cae588873e12e98477aae1de2073df3ac6cc92029575b305c8ba',
        preset: 'nasa-abell-3128',
        view: null,
        frames: [
            { name: 'full', rect: FULL_RECT },
            { name: 'core', rect: [0.4, 0.38, 0.6, 0.62] },
        ],
    },
    {
        id: 'lmc',
        title: 'Large Magellanic Cloud',
        url: `${RELEASE}/STScI-01M8PRXMW5SSM5SQ6GC1D3JHFC.jpg`,
        page: `${ASSET}/large-magellanic-cloud/`,
        credit: `NASA, STScI, Caltech/IPAC; Image Processing: ${PROCESSING}, Dario Fadda (STScI), Maxime Rizzo (NASA-GSFC), Rachel Akeson (Caltech/IPAC), Andrea Bellini (STScI)`,
        sha256: 'b2b0a04fe662cf7104f46f91f357507371ac8acd9b1ca2b23057f72d3cb90506',
        preset: 'spread-hues',
        view: null,
        frames: [],
    },
];

/** The display the bench reads is the preset's, opaque. */
export const BENCH_OPACITY = 1;
