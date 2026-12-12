import { createSlice } from '@reduxjs/toolkit'
import type { PayloadAction } from '@reduxjs/toolkit'

export type IndexState = {
  status: 'idle' | 'loading' | 'ready' | 'error'
  generation: number
  error: string | null
}

const initialState: IndexState = { status: 'idle', generation: 0, error: null }

const indexSlice = createSlice({
  name: 'index',
  initialState,
  reducers: {
    indexRequested(state) {
      state.status = 'loading'
      state.error = null
    },
    indexLoaded(state, _action: PayloadAction<{ count: number }>) {
      state.status = 'ready'
      state.generation += 1
    },
    indexFailed(state, action: PayloadAction<{ message: string }>) {
      state.status = 'error'
      state.error = action.payload.message
    },
  },
})

export const { indexRequested, indexLoaded, indexFailed } = indexSlice.actions
export default indexSlice.reducer
