/**
 * Names a sky layer the debug toolbar can switch on and off.
 * The sky adapter's layer setters are keyed by it, so a new id does not compile until routed there.
 */
export type LayerId = 'background' | 'coverage' | 'constellations';
