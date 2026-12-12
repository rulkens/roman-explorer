import type { AladinInstance } from 'aladin-lite';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { watchAreaSelect } from '../../src/services/skyAdapter/events/areaSelect';

function fakeHost(isCanvas = true) {
    return Object.assign(new EventTarget(), {
        matches: () => isCanvas,
        setPointerCapture: vi.fn(),
    });
}
const event = (type: string, props: object = {}) => Object.assign(new Event(type), props);
const settle = () => new Promise((r) => setTimeout(r));

let fire: ReturnType<typeof vi.fn>;
let aladin: AladinInstance;
beforeEach(() => {
    vi.stubGlobal('window', new EventTarget());
    fire = vi.fn();
    aladin = { fire, showReticle: vi.fn() } as unknown as AladinInstance;
});
afterEach(() => vi.unstubAllGlobals());

function setup(host = fakeHost()) {
    const hooks = { clearHover: vi.fn(), onTap: vi.fn(), swallowClick: vi.fn() };
    watchAreaSelect(host as unknown as HTMLElement, aladin, vi.fn(), hooks);
    return { host, hooks };
}
const shiftDown = (host: EventTarget) =>
    host.dispatchEvent(event('pointerdown', { shiftKey: true, button: 0, pointerId: 7 }));
const esc = () => window.dispatchEvent(event('keydown', { key: 'Escape' }));

test('a plain drag still reaches Aladin after an Esc-cancelled box', async () => {
    const { host } = setup();
    shiftDown(host);
    esc();
    window.dispatchEvent(event('pointerup'));
    await settle();

    host.dispatchEvent(event('pointerdown', { shiftKey: false, button: 0 }));
    const move = event('mousemove', { buttons: 1, stopPropagation: vi.fn() });
    host.dispatchEvent(move);
    expect(move.stopPropagation).not.toHaveBeenCalled();
});

test('the rest of a cancelled drag is kept from panning, and its release tells the click handler to stand down', () => {
    const { host, hooks } = setup();
    shiftDown(host);
    esc();
    const move = event('mousemove', { buttons: 1, stopPropagation: vi.fn() });
    host.dispatchEvent(move);
    expect(move.stopPropagation).toHaveBeenCalled();
    expect(hooks.swallowClick).toHaveBeenCalled();
});

test('the box captures the pointer so it follows over panels', () => {
    const { host } = setup();
    shiftDown(host);
    expect(host.setPointerCapture).toHaveBeenCalledWith(7);
});

test('a Shift-press on Aladin furniture other than the sky does not arm the selector', () => {
    const { host } = setup(fakeHost(false));
    shiftDown(host);
    expect(fire).not.toHaveBeenCalled();
});

test('losing the window mid-drag leaves the selector', () => {
    const { host } = setup();
    shiftDown(host);
    window.dispatchEvent(event('blur'));
    expect(fire).toHaveBeenCalledWith('default');
});
