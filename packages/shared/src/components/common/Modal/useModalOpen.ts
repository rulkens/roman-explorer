import { useEffect, type RefObject } from 'react';

/**
 * useModalOpen — shows the native `<dialog>` as a modal while `open` and closes it otherwise.
 * On open, `initialFocus` takes focus: React's `autoFocus` fires at mount, while the dialog is
 * still closed, and the dialog's own pick would be its first control, the header's close.
 */
export function useModalOpen(
    dialogRef: RefObject<HTMLDialogElement | null>,
    open: boolean,
    initialFocus: RefObject<HTMLElement | null>,
): void {
    useEffect(() => {
        const dialog = dialogRef.current;
        if (!dialog) return;
        if (open && !dialog.open) {
            dialog.showModal();
            initialFocus.current?.focus();
        } else if (!open && dialog.open) dialog.close();
    }, [dialogRef, open, initialFocus]);
}
