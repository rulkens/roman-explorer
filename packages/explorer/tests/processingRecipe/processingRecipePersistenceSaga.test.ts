import { configureStore } from '@reduxjs/toolkit';
import type { Middleware } from '@reduxjs/toolkit';
import type { Vec3 } from '@roman-explorer/shared/@types/math/Vec3';
import createSagaMiddleware from 'redux-saga';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createProcessingRecipeFiles } from '../../src/services/processingRecipeFiles/processingRecipeFiles';
import {
    libraryLoaded,
    mixChanged,
    processingRecipeChosen,
    processingRecipeSaved,
    processingRecipeSavedAs,
    stepPatched,
} from '../../src/store/processingRecipe/actions';
import {
    PRESETS,
    PROCESSING_RECIPE_CURRENT_STORAGE_KEY,
    PROCESSING_RECIPE_INITIAL_STATE,
    PROCESSING_RECIPES_STORAGE_KEY,
} from '../../src/store/processingRecipe/processingRecipe.constants';
import { processingRecipePersistenceSaga } from '../../src/store/processingRecipe/processingRecipePersistenceSaga';
import { processingRecipeSlice } from '../../src/store/processingRecipe/processingRecipeSlice';

type Fetch = (url: string, init?: RequestInit) => Promise<Response>;

const mine = {
    ...PRESETS['spread-hues'],
    id: 'mine-1',
    name: 'Mine',
    updatedAt: '2026-01-01T00:00:00.000Z',
};
const listsNothing: Fetch = async (_url, init) =>
    init?.method ? new Response(null, { status: 204 }) : Response.json([]);

function fakeStorage(entries: Record<string, string>) {
    const items = new Map(Object.entries(entries));
    return {
        getItem: (key: string) => items.get(key) ?? null,
        setItem: (key: string, value: string) => void items.set(key, value),
    };
}

/** The real reducers, the real processing recipe files over a fake fetch, and a fake localStorage. */
function start(local: Record<string, string>, fetch: Fetch, storage = fakeStorage(local)) {
    const fetchSpy = vi.fn(fetch);
    vi.stubGlobal('localStorage', storage);
    vi.stubGlobal('fetch', fetchSpy);
    const seen: string[] = [];
    const record: Middleware = () => (next) => (action) => {
        seen.push((action as { type: string }).type);
        return next(action);
    };
    const saga = createSagaMiddleware({
        context: { processingRecipeFiles: createProcessingRecipeFiles() },
    });
    const store = configureStore({
        reducer: { processingRecipe: processingRecipeSlice.reducer },
        middleware: (getDefault) => getDefault().concat(saga, record),
    });
    const task = saga.run(processingRecipePersistenceSaga);
    const processingRecipe = () => store.getState().processingRecipe;
    // Actions before the library loads are dropped by design, so every test waits for it.
    const loaded = () => vi.waitFor(() => expect(seen).toContain(libraryLoaded.type));
    return { store, storage, fetchSpy, task, processingRecipe, loaded };
}

afterEach(() => vi.unstubAllGlobals());

describe('processing recipe persistence', () => {
    it('a corrupt localStorage entry leaves the presets and reports an issue', async () => {
        const broken = { ...mine, id: 'broken', version: 9 };
        const { processingRecipe, loaded, task } = start(
            {
                [PROCESSING_RECIPES_STORAGE_KEY]: JSON.stringify({ 'mine-1': mine, broken }),
                [PROCESSING_RECIPE_CURRENT_STORAGE_KEY]: '{"version": 1, "id": "cut off',
            },
            listsNothing,
        );
        await loaded();
        expect(processingRecipe().issues).toHaveLength(2);
        expect(Object.keys(processingRecipe().saved)).toEqual(['mine-1']);
        expect(processingRecipe().current).toEqual(PROCESSING_RECIPE_INITIAL_STATE.current);
        task.cancel();
    });

    it('an unreachable server still saves locally and says so', async () => {
        const { store, storage, processingRecipe, loaded, task } = start({}, async () => {
            throw new TypeError('fetch failed');
        });
        await loaded();
        store.dispatch(processingRecipeSavedAs('Mine'));
        await vi.waitFor(() => expect(processingRecipe().disk).toBe('unreachable'));
        const local = JSON.parse(storage.getItem(PROCESSING_RECIPES_STORAGE_KEY) ?? '{}');
        expect(Object.values(local)).toMatchObject([{ name: 'Mine' }]);
        task.cancel();
    });

    it('a refusing server says why, in its own words', async () => {
        const { store, processingRecipe, loaded, task } = start({}, async (url, init) =>
            init?.method ? new Response('bad preset id', { status: 400 }) : listsNothing(url),
        );
        await loaded();
        store.dispatch(processingRecipeSavedAs('Mine'));
        await vi.waitFor(() => expect(processingRecipe().disk).toBe('failed'));
        expect(processingRecipe().diskReason).toBe('bad preset id');
        task.cancel();
    });

    it('storage that throws still lets a save reach the dev server', async () => {
        const blocked = {
            getItem: (): string | null => {
                throw new DOMException('blocked', 'SecurityError');
            },
            setItem: () => {
                throw new DOMException('full', 'QuotaExceededError');
            },
        };
        const { store, processingRecipe, loaded, task } = start({}, listsNothing, blocked);
        await loaded();
        store.dispatch(processingRecipeSavedAs('Mine'));
        await vi.waitFor(() => expect(processingRecipe().disk).toBe('saved'));
        task.cancel();
    });

    it('Save keeps the id, Save as makes a new one', async () => {
        const local = { [PROCESSING_RECIPES_STORAGE_KEY]: JSON.stringify({ 'mine-1': mine }) };
        const { store, fetchSpy, processingRecipe, loaded, task } = start(local, listsNothing);
        await loaded();

        store.dispatch(processingRecipeSaved()); // current is a preset: never overwritten
        expect(fetchSpy).toHaveBeenCalledTimes(1);

        store.dispatch(processingRecipeChosen('mine-1'));
        store.dispatch(stepPatched({ kind: 'display', patch: { opacity: 0.3 } }));
        store.dispatch(processingRecipeSaved());
        await vi.waitFor(() => expect(processingRecipe().disk).toBe('saved'));
        expect(fetchSpy).toHaveBeenLastCalledWith('/processing-recipes/mine-1', expect.anything());
        expect(Object.keys(processingRecipe().saved)).toEqual(['mine-1']);
        expect(processingRecipe().saved['mine-1'].updatedAt > mine.updatedAt).toBe(true);

        const mix = [{ filter: 'F062', color: [0, 0, 1] as Vec3 }, { filter: 'F158' }];
        store.dispatch(mixChanged(mix));
        store.dispatch(processingRecipeSavedAs('Copy'));
        await vi.waitFor(() => expect(Object.keys(processingRecipe().saved)).toHaveLength(2));
        const copy = processingRecipe().current;
        expect(processingRecipe().saved[copy.id].mix).toEqual(mix);
        expect(copy.id).not.toBe('mine-1');
        expect(copy.id).toMatch(/^[a-z0-9-]{1,64}$/); // the dev server's id rule (processingRecipesPlugin)
        expect(copy.name).toBe('Copy');
        task.cancel();
    });
});
