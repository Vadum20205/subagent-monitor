import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { Rec } from '../types'

const agents = atom({ plugin: 'subagent-monitor', key: 'agents' } as const, [] as Rec[])
const now = atom({ plugin: 'subagent-monitor', key: 'now' } as const, 0)

const short = (m: string) => m.replace(/^claude-/, '').replace(/-\d{8}$/, '')
const fmt = (ms: number) => {
  const s = Math.max(0, Math.round(ms / 1000))
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`
}
const isLive = (s: string) => s === 'running' || s === 'pending' || s === 'waiting'

export const register: Register = on => {
  let timer: { cancel: () => void } | undefined

  const ensureTimer = ($: any) => {
    if (timer) return
    timer = $.clock.every(500, async () => {
      const t = await $.clock.now()
      const list = await $.agent.list()
      const known = new Map((await read($, agents)).map(r => [r.id, r]))
      let changed = false

      for (const a of list) {
        const old = known.get(a.id)
        const live = isLive(a.status)
        const rec: Rec = {
          id: a.id,
          type: a.type,
          model: a.model ?? old?.model ?? '?',
          description: a.description,
          start: a.startTime,
          end: live ? null : (old?.end ?? t),
          status: a.status,
        }
        if (!old || old.status !== rec.status || old.model !== rec.model) changed = true
        known.set(a.id, rec)
      }

      // agents dropped from the engine's list while running: close them
      for (const [id, r] of known) {
        if (r.end === null && !list.some(a => a.id === id)) {
          known.set(id, { ...r, end: t, status: 'completed' })
          changed = true
        }
      }

      const anyLive = [...known.values()].some(r => r.end === null)
      if (changed) await update($, agents, () => [...known.values()])
      if (anyLive) await update($, now, () => t)
    })
  }

  on('session.start', async ($, e, next) => {
    timer?.cancel()
    timer = undefined
    ensureTimer($)
    return next(e)
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    ensureTimer($)
    const list = await read($, agents)
    if (e.props.hasSurvey || list.length === 0) return next(e)

    const t = (await read($, now)) || (list[list.length - 1]?.start ?? 0)
    const live = list.filter(r => r.end === null)
    const done = list.length - live.length
    const byModel = new Map<string, number>()
    for (const r of list) byModel.set(short(r.model), (byModel.get(short(r.model)) ?? 0) + 1)
    const models = [...byModel].map(([m, n]) => `${m}×${n}`).join(' ')
    const totalMs = list.reduce((s, r) => s + ((r.end ?? t) - r.start), 0)

    const { Box, Text } = $.ui.resolve(e)

    return (
      <Box flexDirection="column">
        <Text dimColor>
          Субагенти: {live.length} працює · {done} завершено · всього {list.length} · {models} · разом {fmt(totalMs)}
        </Text>
        {live.slice(0, 5).map(r => (
          <Text key={r.id}>
            ▶ {r.type} [{short(r.model)}] {fmt(t - r.start)} — {r.description}
          </Text>
        ))}
      </Box>
    )
  })
}
