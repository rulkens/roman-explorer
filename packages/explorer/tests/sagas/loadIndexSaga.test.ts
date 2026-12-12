import type { Skycell } from '@roman-explorer/data/skycells/Skycell'
import { runSaga } from 'redux-saga'
import { afterEach, expect, test, vi } from 'vitest'
import { getSkycellIndex } from '../../src/resources/skycellIndex'
import { loadIndexSaga } from '../../src/sagas/loadIndexSaga'
import { indexFailed, indexLoaded } from '../../src/store/index/indexSlice'

const cell = (name: string): Skycell => ({ name, corners: [], programs: [], filters: [] })

async function run() {
  const dispatched: unknown[] = []
  await runSaga({ dispatch: (action) => dispatched.push(action) }, loadIndexSaga).toPromise()
  return dispatched
}

afterEach(() => vi.unstubAllGlobals())

test('loadIndexSaga stores the index and reports its count', async () => {
  const cells = [cell('a'), cell('b')]
  vi.stubGlobal('fetch', async () => ({ ok: true, json: async () => cells }))
  expect(await run()).toEqual([indexLoaded({ count: 2 })])
  expect(getSkycellIndex()?.byName.get('a')).toBe(cells[0])
})

test('loadIndexSaga reports a missing file as indexFailed', async () => {
  vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 }))
  const [action] = (await run()) as ReturnType<typeof indexFailed>[]
  expect(action.type).toBe(indexFailed.type)
  expect(action.payload.message).toContain('build-index')
})
