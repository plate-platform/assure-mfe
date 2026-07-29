// Bridge from the Assure MFE (which runs inside a shell iframe) to the global
// "Ask Plate" assistant. The shell owns one assistant panel (chat-mfe →
// ai-chat-api). We don't ship a second assistant here — instead we:
//   1. publish what the QA user is looking at, so Ask Plate is context-aware
//      (agents under test, their tools, environments, counts), and
//   2. let the user open Ask Plate with a seeded prompt.
//
// This mirrors the message contract in
// plate-mfe/shell/src/assistant/protocol.js — keep the type strings in sync.
const MSG = Object.freeze({
  CONTEXT_PUBLISH: 'plate:assistant:context:publish',
  CONTEXT_CLEAR: 'plate:assistant:context:clear',
  PANEL_OPEN: 'plate:assistant:panel:open',
})

// Post to the parent shell. In standalone dev (assure-mfe on :3003 without the
// shell) window.parent === window and the message is simply ignored.
function post(message) {
  try {
    window.parent?.postMessage(message, '*')
  } catch {
    /* cross-origin parent that isn't the shell — nothing to do */
  }
}

// Publish (or refresh) the Agent-QA context the shell relays to the chat frame.
// `data` is capped to 8KB by the shell before it reaches the prompt.
export function publishAssistantContext({ scope = 'agent-qa', entity, route, data }) {
  post({ type: MSG.CONTEXT_PUBLISH, mfe: 'assure', scope, entity, route, data })
}

// Clear our context (e.g. on unmount) so a stale snapshot doesn't linger.
export function clearAssistantContext({ scope = 'agent-qa', entity } = {}) {
  post({ type: MSG.CONTEXT_CLEAR, mfe: 'assure', scope, entity })
}

// Open the global Ask Plate panel, optionally seeding the input with a prompt.
// autoSubmit fires it immediately; default just focuses the input so the user
// can edit before sending.
export function askPlate(prompt = '', { autoSubmit = false } = {}) {
  post({ type: MSG.PANEL_OPEN, ...(prompt ? { prompt, autoSubmit } : {}) })
}
