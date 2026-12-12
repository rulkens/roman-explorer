/** Every property a class gets from the classes it composes, transitively and across files. */
import { dirname, relative, resolve } from 'node:path';
import { parseCssModule } from './parseCssModule';

/** property -> the `file .class` that sets it. */
export function composedProps(
    file: string,
    name: string,
    seen = new Set<string>(),
): Map<string, string> {
    const key = `${file} .${name}`;
    const out = new Map<string, string>();
    if (seen.has(key)) return out;
    seen.add(key);
    for (const { names, from } of parseCssModule(file).get(name)?.composes ?? []) {
        const target = from === null ? file : relative('.', resolve(dirname(file), from));
        for (const composed of names) {
            const own = parseCssModule(target).get(composed)?.props ?? [];
            for (const prop of own) out.set(prop, `${target} .${composed}`);
            for (const [prop, setter] of composedProps(target, composed, seen))
                out.set(prop, setter);
        }
    }
    return out;
}
