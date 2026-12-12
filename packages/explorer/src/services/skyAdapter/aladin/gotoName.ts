import type { AladinInstance } from 'aladin-lite';
import type { Vec2 } from '@roman-explorer/shared/@types/math/Vec2';

// Aladin resolves names through Sesame; its error callback fires when nothing matches. It moves the
// view itself when an answer lands, even a superseded one (cache hits skip its own staleness check),
// so a late old answer is undone by returning to the newest answer.
export function makeGotoName(aladin: AladinInstance): (name: string) => Promise<void> {
    let latest = 0;
    let newestAnswer: Vec2 | null = null;
    return (name) =>
        new Promise((resolve, reject) => {
            const id = ++latest;
            newestAnswer = null;
            aladin.gotoObject(name, {
                success: (raDec) => {
                    if (id === latest) {
                        newestAnswer = raDec;
                        resolve();
                    } else if (newestAnswer) aladin.gotoRaDec(...newestAnswer);
                },
                error: () => {
                    // A newer miss leaves the view where it is; an older answer landing later returns here.
                    if (id === latest) newestAnswer = aladin.getRaDec();
                    reject();
                },
            });
        });
}
