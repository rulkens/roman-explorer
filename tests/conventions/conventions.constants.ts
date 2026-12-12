/** A source file longer than this is doing more than one job; split by concern. */
export const MAX_FILE_LINES = 250;
/** A folder with more entries than this wants sub-folders by concern. */
export const MAX_FOLDER_ENTRIES = 12;
export const SOURCE_EXTENSIONS = ['.ts', '.tsx', '.css', '.py'];

/** Relative-import folders a `utils/` file must not reach into: I/O, state and UI live there. */
export const UTILS_FORBIDDEN_FOLDERS = ['services', 'store', 'components', 'api'];
/** Packages a `utils/` file must not import. */
export const UTILS_FORBIDDEN_PACKAGES = [
    'aladin-lite',
    'redux-saga',
    'react',
    'react-dom',
    'react-redux',
    '@reduxjs/toolkit',
];
/** Effects and impurity a `utils/` file must not reference (comments are stripped first). */
export const UTILS_FORBIDDEN_TOKENS = [
    /\bfetch\(/,
    /\bwindow\./,
    /\bdocument\./,
    /\bDate\.now\(/,
    /\bMath\.random\(/,
    /\blocalStorage\b/,
];

/** A slice's `selectors.ts` holds at most this many; past it they split into `selectors/`, one per file. */
export const MAX_SELECTORS_PER_FILE = 5;

/** Properties whose `<name>-*` siblings are not their longhands (`position-area` is no part of `position`). */
export const CSS_NON_SHORTHANDS = ['position'];
