import type { Selection } from '../../../@types/selection/Selection';
import { toggleMember } from './toggleMember';

/** `areaNames` are the skycells the current area resolves to: Shift-clicking inside an area starts from them. */
export function selectionAfterClick(
    current: Selection,
    name: string,
    additive: boolean,
    areaNames: string[],
): Selection {
    if (!additive) return { kind: 'skycells', names: [name] };
    const held =
        current.kind === 'skycells' ? current.names : current.kind === 'area' ? areaNames : [];
    const names = toggleMember(held, name);
    return names.length ? { kind: 'skycells', names } : { kind: 'none' };
}
