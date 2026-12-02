# subagent-monitor

A Claude Code mod that shows subagent activity in a band above the prompt:
how many subagents are running, how many have finished, how many there were
in total, which models they ran on, and how long they have worked. Each
subagent that is running right now gets its own line with its type, model,
elapsed time and task description. The timer updates every second.

The history lives for the current session; a new session starts from zero.
The mod reads only the session's own agent list and sends nothing anywhere.

## Install

At the prompt of a terminal session:

```
/plugin install subagent-monitor --marketplace Vadum20205/subagent-monitor
```

From a shell:

```
claude plugin install subagent-monitor --marketplace Vadum20205/subagent-monitor
```

In the desktop app, where `/plugin` does not run: click + next to the prompt
box, then Plugins, Add marketplace with `Vadum20205/subagent-monitor`, then Add plugin.

## Files

- `hooks/register.tsx`: the mod itself (a `ui.render` hook on `AbovePrompt` and a one-second timer).
- `types/index.d.ts`: the type contract for the mod's session state.
