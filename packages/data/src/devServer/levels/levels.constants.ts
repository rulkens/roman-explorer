/** MAST's public S3 bucket; a coadd is `<base>/<program>/L3/<fileSetName>_coadd.asdf`. */
export const COADD_BASE_URL = 'https://stpubdata.s3.us-east-1.amazonaws.com/roman/public';
/** The `#ASDF BLOCK INDEX` sits in the file's last bytes; 16 KB covers it (spike-verified). */
export const TAIL_BYTES = 16384;
export const SOURCE_COMPRESSION = 'lz4';

export const MANIFEST_FILE = 'manifest.json';
export const EDGES_FILE = 'edges.f32';
export const LEVEL_DIR_PREFIX = 'L';
export const CHUNK_EXTENSION = '.f32';
export const TEMP_SUFFIX = '.tmp';
