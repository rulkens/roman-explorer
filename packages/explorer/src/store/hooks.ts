import { useDispatch, useSelector } from 'react-redux';
import type { AppDispatch } from '../@types/store/AppDispatch';
import type { RootState } from '../@types/store/RootState';
import type { SkycellCache } from '../@types/skycells/SkycellCache';
import { getSkycellCache } from '../services/skycellCache/skycellCache';
import { selectGeneration } from './skycells/selectors';

export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();

/** The skycell cache; subscribes to the store's generation so the component re-renders after each merge. */
export function useSkycellCache(): SkycellCache {
    useAppSelector(selectGeneration);
    return getSkycellCache();
}
