import { useMemo } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch } from '../@types/store/AppDispatch'
import type { RootState } from '../@types/store/RootState'
import type { SkycellIndex } from '../@types/skycells/SkycellIndex'
import { getSkycellIndex } from '../resources/skycellIndex'

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()

/** The loaded index, re-read whenever the store's generation bumps. */
export function useSkycellIndex(): SkycellIndex | null {
  const generation = useAppSelector((state) => state.index.generation)
  return useMemo(() => getSkycellIndex(), [generation])
}
