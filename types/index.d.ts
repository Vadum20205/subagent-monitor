export type Rec = {
  id: string
  type: string
  model: string
  description: string
  start: number
  end: number | null
  status: string
}

declare module 'claude-code' {
  interface PluginState {
    'subagent-monitor': { agents: Rec[]; now: number }
  }
}
