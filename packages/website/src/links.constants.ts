/** MAST's public bucket: every L3 file set has `<program>/L3/<fileSetName>_thumb.png`, 256 px square, CORS open. */
export const THUMB_BASE_URL = 'https://stpubdata.s3.us-east-1.amazonaws.com/roman/public/';
export const THUMB_SUFFIX = '_thumb.png';
export const THUMB_SIZE_PX = 256;
/** MAST's Roman WFI search form; it has no verified per-program link, so pages name the program beside it. */
export const MAST_SEARCH_URL = 'https://mast.stsci.edu/search/ui/#/roman_wfi';
/** STScI's plain-words descriptions of the commissioning datasets, the source of the notes. */
export const STSCI_DATASETS_URL =
    'https://roman-docs.stsci.edu/roman-news-hub/roman-commissioning-datasets';
