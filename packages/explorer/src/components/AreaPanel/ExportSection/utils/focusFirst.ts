/** Moves focus to the first control inside `root`, so the next key lands where the person is working. */
export function focusFirst(root: HTMLElement | null): void {
    root?.querySelector<HTMLElement>(
        'select:not(:disabled), input:not(:disabled), button:not(:disabled)',
    )?.focus();
}
