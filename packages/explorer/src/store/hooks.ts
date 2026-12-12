import { useMemo } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch } from '../@types/store/AppDispatch';
import type { RootState } from '../@types/store/RootState';
import type { SkycellCache } from '../@types/skycells/SkycellCache';
import { getSkycellCache } from '../resources/skycellCache';

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

/** The skycell cache, re-read whenever the store's generation bumps. */
export function useSkycellCache(): SkycellCache {
    const generation = useAppSelector((state) => state.skycells.generation);
    return useMemo(() => getSkycellCache(), [generation]);
}
