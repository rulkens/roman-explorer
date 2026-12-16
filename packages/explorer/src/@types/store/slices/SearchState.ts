/**
 * The status of the object-name search.
 * 'notFound' when Sesame cannot resolve the name; editing the text returns it to 'idle'.
 */
export type SearchState = { status: 'idle' | 'searching' | 'notFound' };
