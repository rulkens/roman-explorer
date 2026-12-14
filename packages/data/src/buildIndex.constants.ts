export const INVENTORY = new URL('../mast/inventory.jsonl', import.meta.url);
export const SEED = new URL('../build/seed.sql', import.meta.url);
export const MOC = new URL('../../explorer/public/data/coverage.moc.json', import.meta.url);
export const REGIONS = new URL('../regions.json', import.meta.url);
/** `measure-gains` writes its observation files here; `solve-gains` reads them. */
export const GAINS_DIR = new URL('../build/gains/', import.meta.url);
export const DETECTOR_GAINS_FILE = new URL('../detectorGains.json', import.meta.url);
