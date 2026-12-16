import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';
import type { VisitRuleName } from './visits/VisitRuleName';

/**
 * A hand-curated sky region whose coadds get preview levels.
 * `centre` is [ra, dec] degrees (ICRS); a skycell is inside when its centre is within `radiusDeg`.
 * `visit` picks each skycell × filter's coadd; absent means the longest exposure.
 */
export type Region = { name: string; centre: Vec2; radiusDeg: number; visit?: VisitRuleName };
