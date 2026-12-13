/**
 * IconButton — a chrome-less button that shows only an icon. With no text, `label` is its
 * accessible name; the icon (children) is sized by the caller and hidden from assistive tech by Icon.
 */

import type { ButtonHTMLAttributes, ReactNode } from 'react';
import styles from './IconButton.module.css';

/**
 * IconButton's props: its accessible `label`, the icon as children, and any native button attribute.
 * `type` is fixed to 'button', so it never submits a form it sits in.
 */
export type IconButtonProps = {
    readonly label: string;
    readonly children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children' | 'aria-label' | 'type' | 'className'>;

function IconButton({ label, children, ...rest }: IconButtonProps): ReactNode {
    return (
        <button type="button" aria-label={label} className={styles.root} {...rest}>
            {children}
        </button>
    );
}

export default IconButton;
