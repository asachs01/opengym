/* override_day: assign a routine (or rest) to a specific date, overriding the weekly schedule
   for just that day — the same write Aaron's fork MCP exposed as `opengym_set_today_plan`.
   Upstream roadmap lists this as `override_day` (next); this ships it now so the fork upgrade
   does not drop the capability.

   Uses lib/day-pick.ts setDayPick (the app's own writer) and writePlan (revision-safe PUT). */
import { z } from 'zod'
import { isoDate } from './tools.js'
import { writePlan } from './routine-tools.js'
import { setDayPick, dayPick } from '../../frontend/src/lib/day-pick.ts'

const localIso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')

/**
 * Apply a one-off day override on `S` (mutated). `p`: { date?, routine_id?, rest?, clear? }.
 * Returns { problems } or { date, pick, what }.
 */
export function applyOverrideDay(S, p, now = Date.now()) {
  const today = localIso(new Date(now))
  const d = p.date || today
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { problems: [{ field: 'date', problem: 'YYYY-MM-DD' }] }

  if (p.clear === true) {
    setDayPick(S, d, null)
    return { date: d, pick: null, what: `cleared override on ${d}` }
  }

  if (p.rest === true || p.routine_id == null || p.routine_id === '' || p.routine_id === 'rest') {
    setDayPick(S, d, 'rest')
    return { date: d, pick: 'rest', what: `rest day on ${d}` }
  }

  const id = String(p.routine_id)
  if (!(S.routines || []).some(r => r && r.id === id)) {
    return { problems: [{ field: 'routine_id', problem: `no routine with id "${id}" — check list_routines` }] }
  }
  setDayPick(S, d, [id])
  return { date: d, pick: id, what: `override ${d} → ${id}` }
}

export const overrideDay = {
  name: 'override_day',
  description: [
    'Override the weekly plan for one date: assign a routine, mark the day as rest, or clear the override so the weekday plan returns.',
    'Same effect as the app\'s day sheet (reschedule / rest for this day only). Defaults to today when `date` is omitted.',
    'Pass routine_id for a specific routine, rest: true (or routine_id "rest"/null) for a rest day, or clear: true to remove the override.',
  ].join(' '),
  schema: {
    date: isoDate().optional().describe('YYYY-MM-DD to override; defaults to today.'),
    routine_id: z.string().nullable().optional().describe('Routine id to schedule that day, or null/"rest" for a rest day.'),
    rest: z.boolean().optional().describe('Mark the day as rest (same as routine_id null/"rest").'),
    clear: z.boolean().optional().describe('Remove the override so the weekday plan applies again.'),
    dry_run: z.boolean().optional(),
  },
  handler: async (p, { env = process.env, fetchImpl } = {}) => {
    const now = Date.now()
    return writePlan({
      env, fetchImpl, dryRun: p.dry_run === true,
      change: S => {
        if (!S.dayPlan || typeof S.dayPlan !== 'object') S.dayPlan = {}
        return applyOverrideDay(S, p, now)
      },
      view: (S, out) => ({
        date: out.date,
        override: out.pick,
        day_pick: dayPick(S, out.date),
        day_plan_value: S.dayPlan?.[out.date] ?? null,
      }),
    })
  },
}

export const DAY_PLAN_TOOLS = [overrideDay]
