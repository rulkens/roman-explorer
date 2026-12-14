/**
 * SaveAs — the save-as icon beside the preset select, and the modal it opens to name the copy.
 * Closing without saving (Escape, Cancel, a click outside) keeps the typed name for next time;
 * a problem with the name shows once Save was tried, then follows the typing.
 */

import { useId, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import Button from '@roman-explorer/shared/components/common/Button/Button';
import IconButton from '@roman-explorer/shared/components/common/IconButton/IconButton';
import Modal from '@roman-explorer/shared/components/common/Modal/Modal';
import ModalContent from '@roman-explorer/shared/components/common/Modal/ModalContent/ModalContent';
import ModalFooter from '@roman-explorer/shared/components/common/Modal/ModalFooter/ModalFooter';
import ModalHeader from '@roman-explorer/shared/components/common/Modal/ModalHeader/ModalHeader';
import FloppyIcon from '@roman-explorer/shared/components/icons/FloppyIcon/FloppyIcon';
import { presetNameProblem } from '../../../../utils/processingRecipe/presetNameProblem';
import {
    CANCEL_LABEL,
    CONFIRM_LABEL,
    NAME_KEYS_HINT,
    NAME_LABEL,
    NAME_PLACEHOLDER,
    SAVE_AS_ICON_SIZE,
    SAVE_AS_LABEL,
    SAVE_AS_TITLE,
    nameProblemText,
} from './SaveAs.constants';
import styles from './SaveAs.module.css';

/**
 * Props of the save-as control: the names already in the preset picker, and the save itself.
 * `onSaveAs` gets a trimmed name that is neither empty nor one of `takenNames`.
 */
export type SaveAsProps = {
    readonly takenNames: readonly string[];
    readonly onSaveAs: (name: string) => void;
};

function SaveAs({ takenNames, onSaveAs }: SaveAsProps): ReactNode {
    const [open, setOpen] = useState(false);
    const [draft, setDraft] = useState('');
    const [tried, setTried] = useState(false);
    const nameField = useRef<HTMLInputElement>(null);
    const errorId = useId();
    const problem = tried ? presetNameProblem(draft, takenNames) : null;

    function close() {
        setOpen(false);
        setTried(false);
    }
    function submit() {
        if (presetNameProblem(draft, takenNames)) {
            setTried(true);
            nameField.current?.focus();
            return;
        }
        onSaveAs(draft.trim());
        setDraft('');
        close();
    }

    return (
        <>
            <IconButton label={SAVE_AS_LABEL} title={SAVE_AS_LABEL} onClick={() => setOpen(true)}>
                <FloppyIcon size={SAVE_AS_ICON_SIZE} />
            </IconButton>
            <Modal open={open} onClose={close} onSubmit={submit} initialFocus={nameField}>
                <ModalHeader title={SAVE_AS_TITLE} onClose={close} />
                <ModalContent>
                    <label className={styles.label}>
                        {NAME_LABEL}
                        <input
                            ref={nameField}
                            className={styles.name}
                            type="text"
                            autoComplete="off"
                            placeholder={NAME_PLACEHOLDER}
                            value={draft}
                            aria-invalid={problem !== null}
                            aria-describedby={problem ? errorId : undefined}
                            onChange={(e) => setDraft(e.target.value)}
                        />
                    </label>
                    {problem && (
                        <p id={errorId} className={styles.error} role="alert">
                            {nameProblemText(problem, draft.trim())}
                        </p>
                    )}
                </ModalContent>
                <ModalFooter>
                    <span className={styles.keys}>{NAME_KEYS_HINT}</span>
                    <Button onClick={close}>{CANCEL_LABEL}</Button>
                    <Button type="submit" variant="primary">
                        {CONFIRM_LABEL}
                    </Button>
                </ModalFooter>
            </Modal>
        </>
    );
}

export default SaveAs;
