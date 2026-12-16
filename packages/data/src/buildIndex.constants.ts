export const INVENTORY = new URL('../mast/inventory.jsonl', import.meta.url);
export const SEED = new URL('../build/seed.sql', import.meta.url);
export const MOC = new URL('../../explorer/public/data/coverage.moc.json', import.meta.url);
export const REGIONS = new URL('../regions.json', import.meta.url);
/** `measure-gains` writes its observation files here; `solve-gains` reads them. */
export const GAINS_DIR = new URL('../build/gains/', import.meta.url);
export const DETECTOR_GAINS_FILE = new URL('../detectorGains.json', import.meta.url);
/** Where the programs site reads its generated records; hand-written `<id>.mdx` notes sit beside them. */
export const PROGRAMS_DIR = new URL('../../website/content/programs/', import.meta.url);
/** Only these files are `build-programs`' own; it never touches the notes. */
export const PROGRAM_FILE_EXTENSION = '.json';
