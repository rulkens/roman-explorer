import type { SkyAdapter } from '../../@types/sky/SkyAdapter';

let current: SkyAdapter | null = null;

export function getSkyAdapter(): SkyAdapter | null {
    return current;
}

export function setSkyAdapter(adapter: SkyAdapter | null): void {
    current = adapter;
}
