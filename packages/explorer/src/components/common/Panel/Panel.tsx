/**
 * Panel — a glass panel over the sky: an optional PanelHeader, a PanelContent and an optional
 * PanelFooter stacked in a column. It is named by its header's heading. Placement (corner, size,
 * max height, pointer events, narrow-screen rules) stays with the caller; see `className`.
 */
import { useId } from 'react';
import type { ReactNode } from 'react';
import { PanelHeadingIdContext } from './PanelHeadingIdContext';

/**
 * Panel's props: the caller's placement class, the landmark element and the header/content/footer.
 * `className` must compose `root` from Panel.module.css and add only placement: composing, rather
 * than appending a class beside Panel's own, lets cssComposes.test catch a placement rule that
 * would race the panel's chrome or layout.
 */
export type PanelProps = {
    readonly className: string;
    readonly as?: 'section' | 'aside';
    readonly children: ReactNode;
};

function Panel({ className, as: Element = 'section', children }: PanelProps): ReactNode {
    const headingId = useId();
    return (
        <Element className={className} aria-labelledby={headingId}>
            <PanelHeadingIdContext value={headingId}>{children}</PanelHeadingIdContext>
        </Element>
    );
}

export default Panel;
