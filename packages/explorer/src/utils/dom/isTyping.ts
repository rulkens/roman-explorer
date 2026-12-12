const NON_TEXT_INPUTS = ['checkbox', 'radio', 'button', 'submit', 'reset', 'range'];

/** True when a key event came from somewhere the user is typing text, so shortcuts must stay out of the way. */
export function isTyping(target: EventTarget | null): boolean {
    if (!(target instanceof HTMLElement)) return false;
    if (target instanceof HTMLInputElement) return !NON_TEXT_INPUTS.includes(target.type);
    return target.isContentEditable || ['TEXTAREA', 'SELECT'].includes(target.tagName);
}
