import { describe, test, expect, beforeEach, afterEach, vi } from 'vitest'
import { overrideDay, applyOverrideDay } from '../src/day-plan-tools.js'
import { _resetWriteWindow } from '../src/write-tools.js'
import { toolAllowed } from '../src/server.js'

const NOW = new Date('2026-12-08T12:00:00').getTime()
const ROUTINES = [
  { id: 'push', name: 'Push', ex: [] },
  { id: 'pull', name: 'Pull', ex: [] },
]

function stub(doc) {
  const s = { doc: structuredClone(doc), rev: 4, puts: [] }
  const json = (status, body) => ({ ok: status < 300, status, json: async () => body })
  const fetchImpl = async (url, opts = {}) => {
    const path = new URL(url).pathname
    if (path === '/api/me') return json(200, { user: { id: 'u1' } })
    if (opts.method === 'PUT') { const b = JSON.parse(opts.body); s.puts.push(b); s.doc = b.state; s.rev++; return json(200, { ok: true, rev: s.rev }) }
    return json(200, { state: s.doc, rev: s.rev })
  }
  return { s, env: { OPENGYM_URL: 'http://127.0.0.1:3000', OPENGYM_TOKEN: 'tok.secret' }, fetchImpl }
}

describe('override_day (fork: Aaron set_today_plan)', () => {
  beforeEach(() => { _resetWriteWindow(); vi.useFakeTimers({ now: NOW, toFake: ['Date'] }) })
  afterEach(() => vi.useRealTimers())

  test('assigns a routine to today and writes over the read revision', async () => {
    const { s, env, fetchImpl } = stub({ unit: 'kg', routines: ROUTINES, week: { 1: 'push' }, dayPlan: {} })
    const r = await overrideDay.handler({ routine_id: 'pull' }, { env, fetchImpl })
    expect(r).toMatchObject({ saved: true, date: '2026-12-08', override: 'pull', revision: 5 })
    expect(s.puts[0].baseRev).toBe(4)
    expect(s.doc.dayPlan['2026-12-08']).toBe('pull')
  })

  test('rest: true (and null routine_id) marks a rest day', async () => {
    const { s, env, fetchImpl } = stub({ unit: 'kg', routines: ROUTINES, dayPlan: { '2026-12-08': 'push' } })
    const r = await overrideDay.handler({ rest: true }, { env, fetchImpl })
    expect(r).toMatchObject({ saved: true, override: 'rest' })
    expect(s.doc.dayPlan['2026-12-08']).toBe('rest')
    const again = await overrideDay.handler({ date: '2026-12-09', routine_id: null }, { env, fetchImpl })
    expect(again.override).toBe('rest')
    expect(s.doc.dayPlan['2026-12-09']).toBe('rest')
  })

  test('clear: true removes the override', async () => {
    const { s, env, fetchImpl } = stub({ unit: 'kg', routines: ROUTINES, dayPlan: { '2026-12-08': 'rest' } })
    const r = await overrideDay.handler({ clear: true }, { env, fetchImpl })
    expect(r).toMatchObject({ saved: true, override: null })
    expect(s.doc.dayPlan['2026-12-08']).toBeUndefined()
  })

  test('unknown routine_id is refused; dry_run saves nothing', async () => {
    const { s, env, fetchImpl } = stub({ unit: 'kg', routines: ROUTINES, dayPlan: {} })
    const bad = await overrideDay.handler({ routine_id: 'nope' }, { env, fetchImpl })
    expect(bad.saved).toBe(false)
    expect(bad.problems[0].field).toBe('routine_id')
    const dry = await overrideDay.handler({ routine_id: 'push', dry_run: true }, { env, fetchImpl })
    expect(dry).toMatchObject({ saved: false, dry_run: true, would_save: { override: 'push' } })
    expect(s.puts).toHaveLength(0)
  })

  test('applyOverrideDay mirrors setDayPick for a named date', () => {
    const S = { routines: ROUTINES, dayPlan: {} }
    expect(applyOverrideDay(S, { date: '2026-12-10', routine_id: 'push' }, NOW)).toMatchObject({ pick: 'push' })
    expect(S.dayPlan['2026-12-10']).toBe('push')
  })

  test('only a token with Plans at Change directly gets it', () => {
    expect(toolAllowed('override_day', { plans: 'apply' })).toBe(true)
    expect(toolAllowed('override_day', { plans: 'view', workouts: 'apply' })).toBe(false)
  })
})
