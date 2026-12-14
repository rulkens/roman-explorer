/**
 * Modal — a native `<dialog>` shown with `showModal()`: the page behind goes inert, and on close
 * the browser hands focus back to the control that opened it. Its children (a ModalHeader, a
 * ModalContent, a ModalFooter) sit in one form, so Enter in a field submits. Escape, a click on
 * the backdrop and the header's close all end in `onClose`; the caller keeps whatever was typed.
 */

import { useId, useRef } from 'react';
import type { ReactNode, RefObject } from 'react';
import { ModalTitleIdContext } from './ModalTitleIdContext';
import { useModalOpen } from './useModalOpen';
import styles from './Modal.module.css';

/**
 * Modal's props: whether it is `open`, its two ways out, the field it focuses, and its parts.
 * The caller owns `open`: `onClose` and `onSubmit` only report, the caller sets `open` false.
 * `onSubmit` fires on Enter in a field or a `type="submit"` button in the footer.
 */
export type ModalProps = {
    readonly open: boolean;
    readonly onClose: () => void;
    readonly onSubmit: () => void;
    readonly initialFocus: RefObject<HTMLElement | null>;
    readonly children: ReactNode;
};

function Modal({ open, onClose, onSubmit, initialFocus, children }: ModalProps): ReactNode {
    const titleId = useId();
    const dialogRef = useRef<HTMLDialogElement>(null);
    useModalOpen(dialogRef, open, initialFocus);

    return (
        <dialog
            ref={dialogRef}
            className={styles.root}
            aria-labelledby={titleId}
            closedby="any"
            onClose={onClose}
            // Every key belongs to the modal: no shortcut listening further up (Escape clears the
            // selection, folds a section) may act on the page behind it. Defaults still run.
            onKeyDown={(e) => e.stopPropagation()}
        >
            <form
                noValidate
                onSubmit={(e) => {
                    e.preventDefault();
                    onSubmit();
                }}
            >
                <ModalTitleIdContext value={titleId}>{children}</ModalTitleIdContext>
            </form>
        </dialog>
    );
}

export default Modal;
