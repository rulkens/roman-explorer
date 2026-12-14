import type { ProgramListing } from '../../../@types/programs/ProgramListing';
import { programHref } from '../../../utils/links/programHref';
import { mollweide } from '../../../utils/sky/mollweide';
import { DOT_RADIUS, EDGE_RA, MERIDIAN_RATIO, PARALLELS, SKY_MAP_SCALE } from './SkyMap.constants';
import styles from './SkyMap.module.css';

/**
 * The whole sky in equatorial coordinates (Mollweide, RA 0° in the middle, east to the left)
 * with one dot per field, each linking to its program. The list below carries the same links for
 * the keyboard, so the dots stay out of the tab order.
 */
export type SkyMapProps = { listings: readonly ProgramListing[] };

function SkyMap({ listings }: SkyMapProps) {
    const rx = 2 * Math.SQRT2 * SKY_MAP_SCALE;
    const ry = Math.SQRT2 * SKY_MAP_SCALE;
    const dots = listings.flatMap(({ program, target }) =>
        program.fields.map((field, i) => {
            const [x, y] = mollweide(field.centre[0], field.centre[1]);
            return {
                key: `${program.id}-${i}`,
                href: programHref(program.id),
                name: `${program.id} ${target ?? program.title}`,
                cx: x * SKY_MAP_SCALE,
                cy: -y * SKY_MAP_SCALE,
            };
        }),
    );
    return (
        <figure className={styles.root}>
            <svg
                className={styles.map}
                viewBox={`${-rx} ${-ry} ${2 * rx} ${2 * ry}`}
                role="img"
                aria-label={`Sky map: ${dots.length} fields`}
            >
                <ellipse className={styles.sky} rx={rx} ry={ry} />
                <ellipse className={styles.guide} rx={rx * MERIDIAN_RATIO} ry={ry} />
                <line className={styles.guide} y1={-ry} y2={ry} />
                {PARALLELS.map((dec) => {
                    const [x, y] = mollweide(EDGE_RA, dec);
                    const edge = Math.abs(x) * SKY_MAP_SCALE;
                    const cy = -y * SKY_MAP_SCALE;
                    return (
                        <line
                            key={dec}
                            className={styles.guide}
                            x1={-edge}
                            x2={edge}
                            y1={cy}
                            y2={cy}
                        />
                    );
                })}
                {dots.map(({ key, href, name, cx, cy }) => (
                    <a key={key} href={href} tabIndex={-1}>
                        <title>{name}</title>
                        <circle className={styles.dot} cx={cx} cy={cy} r={DOT_RADIUS} />
                    </a>
                ))}
            </svg>
            <figcaption className={styles.caption}>
                One dot per field. The whole sky in equatorial coordinates: right ascension 0° in
                the middle, increasing to the left; north up.
            </figcaption>
        </figure>
    );
}

export default SkyMap;
