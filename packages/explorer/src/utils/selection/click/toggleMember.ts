/** Adds `member` at the end if absent, removes it if present; the rest keep their order. */
export function toggleMember(list: string[], member: string): string[] {
    return list.includes(member) ? list.filter((m) => m !== member) : [...list, member];
}
