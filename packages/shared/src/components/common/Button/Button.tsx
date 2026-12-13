/**
 * Button — the single push-button primitive: every clickable affordance renders through
 * here so they share padding, border, focus ring and disabled treatment.
 *
 * `font: inherit` is the keystone: the button takes its parent's font, so no prop wiring.
 */

import type { ButtonHTMLAttributes, ReactNode, Ref } from 'react';
import cx from 'classnames';
import styles from './Button.module.css';
import type { ButtonVariant } from '../../../@types/components/ButtonVariant';

/**
 * Button's props: a `variant`, the label as children, and any native button attribute.
 * `type` defaults to 'button', so a Button inside a form never submits it by accident.
 */
export type ButtonProps = {
    readonly variant?: ButtonVariant;
    readonly children: ReactNode;
} & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'children'> & {
        readonly ref?: Ref<HTMLButtonElement>;
    };

function Button({
    variant = 'secondary',
    className,
    type = 'button',
    children,
    ...rest
}: ButtonProps): ReactNode {
    return (
        <button
            type={type}
            className={cx(
                styles.root,
                variant === 'primary' && styles.primary,
                variant === 'ghost' && styles.ghost,
                className,
            )}
            {...rest}
        >
            {children}
        </button>
    );
}

export default Button;
