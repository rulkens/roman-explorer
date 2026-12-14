import type { Crumb } from '../../../@types/site/Crumb';
import styles from './SiteHeader.module.css';

/**
 * The top bar: where the reader is, as a trail from the explorer down to this page.
 * The first step is the explorer itself; the last has no link.
 */
export type SiteHeaderProps = { trail: readonly Crumb[] };

function SiteHeader({ trail }: SiteHeaderProps) {
    return (
        <header className={styles.root}>
            <nav aria-label="Breadcrumb" className={styles.wrap}>
                <ol className={styles.trail}>
                    {trail.map(({ label, href }) => (
                        <li key={label} className={styles.step}>
                            {href === undefined ? (
                                <span aria-current="page">{label}</span>
                            ) : (
                                <a href={href}>{label}</a>
                            )}
                        </li>
                    ))}
                </ol>
            </nav>
        </header>
    );
}

export default SiteHeader;
