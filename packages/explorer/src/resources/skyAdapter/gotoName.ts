import type { AladinInstance } from 'aladin-lite';

// Aladin resolves names through Sesame; its error callback fires when nothing matches.
export function makeGotoName(aladin: AladinInstance): (name: string) => Promise<void> {
    return (name) =>
        new Promise((resolve, reject) => {
            aladin.gotoObject(name, { success: () => resolve(), error: () => reject() });
        });
}
