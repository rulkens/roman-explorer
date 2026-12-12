/** Adds `name` at the end if absent, removes it if present; the rest keep their order. */
export function toggleSkycell(names: string[], name: string): string[] {
    return names.includes(name) ? names.filter((n) => n !== name) : [...names, name];
}
