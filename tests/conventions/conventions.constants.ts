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

/** A trailing `/* geometry: <why> *\/` on a CSS line exempts it from the logical-property and raw-px rules; the reason is required. */
export const CSS_GEOMETRY_MARKER = /\/\*\s*geometry:\s*(\S[^*]*?)\s*\*\//;
/** Physical box and inset properties; each has a logical twin (`inset-inline-start`, `block-size`, `margin-block-end`…). */
export const CSS_PHYSICAL_PROPERTY =
    /^(top|right|bottom|left|(min-|max-)?(width|height)|(margin|padding|scroll-margin|scroll-padding)-(top|right|bottom|left)|border-(top|right|bottom|left)(-\w+)?|border-(top|bottom)-(left|right)-radius)$/;
/** Physical keywords where a logical one exists (`text-align: start`). */
export const CSS_PHYSICAL_VALUES: Readonly<Record<string, readonly string[]>> = {
    'text-align': ['left', 'right'],
    float: ['left', 'right'],
    clear: ['left', 'right'],
};
/** Where a 2px length is a stroke, not a gap: focus rings, borders, rims. 1px is allowed anywhere. */
export const CSS_HAIRLINE_PROPERTY = /^(border|outline|box-shadow)/;
