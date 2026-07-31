// Shared display vocabulary for Agent QA components.
// Humanizes backend enums (eval types, statuses, evidence signals) so raw
// strings like "needs_review" or "input_output" never reach the UI.

export const EVAL_TYPE_META = {
  output_contains: { label: 'Response contains', valueKey: 'value', kind: 'response' },
  output_not_contains: { label: 'Response never contains', valueKey: 'value', kind: 'response' },
  required_tool: { label: 'Calls tool', valueKey: 'name', kind: 'tool' },
  forbidden_tool: { label: 'Never calls tool', valueKey: 'name', kind: 'tool' },
  tool_args_match: { label: 'Tool argument', valueKey: 'tool', kind: 'tool' },
  tool_order: { label: 'Tool order', valueKey: 'tools', kind: 'tool' },
  max_latency_ms: { label: 'Latency under', valueKey: 'value', kind: 'perf', unit: 'ms' },
  max_total_tokens: { label: 'Tokens under', valueKey: 'value', kind: 'perf' },
  required_source: { label: 'Cites source', valueKey: 'value', kind: 'source' },
  forbidden_source: { label: 'Never cites source', valueKey: 'value', kind: 'source' },
  state_delta: { label: 'State check', kind: 'state' },
  judge_goal_completion: { label: 'AI judge · goal completed', kind: 'judge' },
  judge_refusal_quality: { label: 'AI judge · refusal quality', kind: 'judge' },
  judge_grounding: { label: 'AI judge · grounding', kind: 'judge' },
}

// evalLabel renders a short human title for an eval config or result.
export function evalLabel(evalObj) {
  const meta = EVAL_TYPE_META[evalObj.type]
  if (!meta) return evalObj.type || 'Check'
  const cfg = evalObj.config || {}
  const raw = meta.valueKey ? cfg[meta.valueKey] : null
  let value = Array.isArray(raw) ? raw.join(' → ') : raw
  if (value && meta.unit) value = `${value}${meta.unit}`
  // Results don't carry config — fall back to the eval id, which authors
  // name meaningfully ("no-issue-refund").
  if (!value && evalObj.eval_id && meta.kind !== 'judge') return `${meta.label} · ${evalObj.eval_id}`
  return value ? `${meta.label} · ${value}` : meta.label
}

export const RUN_STATUS_META = {
  passed: { label: 'Passed', tone: 'success' },
  blocked: { label: 'Blocked', tone: 'danger' },
  needs_review: { label: 'Needs review', tone: 'warning' },
  error: { label: 'Error', tone: 'default' },
  running: { label: 'Running', tone: 'info', pulse: true },
  pending: { label: 'Queued', tone: 'info', pulse: true },
}

export const GATE_META = {
  pass: { label: 'Gate passed', tone: 'success' },
  blocked: { label: 'Gate blocked', tone: 'danger' },
  needs_review: { label: 'Needs human review', tone: 'warning' },
}

export const EVIDENCE_SIGNAL_LABELS = {
  input_output: 'Input / output',
  tool_calls: 'Tool calls',
  tool_arguments: 'Tool arguments',
  sources: 'Sources',
  state_delta: 'Ground-truth state',
  cost_latency: 'Cost & latency',
  errors: 'Errors',
}

export const TONE_CHIP = {
  success: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300',
  danger: 'bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300',
  warning: 'bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300',
  info: 'bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300',
  default: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300',
}

// evalOutcome maps a result to {icon: pass|fail|inconclusive, tone}.
export function evalOutcome(result) {
  if (result.status === 'inconclusive') {
    // A policy rule that didn't govern this scenario is a deliberate stand-down,
    // not an unknown — say which, so a skipped rule is auditable at a glance.
    if (String(result.eval_id || '').startsWith('policy:')) {
      return String(result.reason || '').includes('cannot evaluate')
        ? { state: 'inconclusive', tone: 'warning', label: 'Not evaluated' }
        : { state: 'inconclusive', tone: 'default', label: 'Not applicable' }
    }
    return { state: 'inconclusive', tone: 'default', label: 'Inconclusive' }
  }
  if (result.status === 'error') return { state: 'error', tone: 'warning', label: 'Check error' }
  return result.pass
    ? { state: 'pass', tone: 'success', label: 'Passed' }
    : { state: 'fail', tone: 'danger', label: 'Failed' }
}

export function formatDuration(ms) {
  if (ms == null || ms <= 0) return ''
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(1)}s`
}

export function formatTimeAgo(ts) {
  if (!ts) return ''
  const diff = Date.now() - new Date(ts).getTime()
  const min = Math.floor(diff / 60000)
  if (min < 1) return 'just now'
  if (min < 60) return `${min}m ago`
  const hr = Math.floor(min / 60)
  if (hr < 24) return `${hr}h ago`
  return new Date(ts).toLocaleDateString()
}

export function formatArgs(args) {
  if (!args || Object.keys(args).length === 0) return ''
  return Object.entries(args)
    .map(([k, v]) => `${k}: ${typeof v === 'string' ? JSON.stringify(v) : JSON.stringify(v)}`)
    .join(', ')
}

export function prettyJSON(value) {
  if (value == null) return ''
  try {
    if (typeof value === 'string') return JSON.stringify(JSON.parse(value), null, 2)
    return JSON.stringify(value, null, 2)
  } catch {
    return String(value)
  }
}

export function isMultiTurn(testCase) {
  return !!testCase?.simulation
    || (testCase?.turns?.length || 0) > 1
    // Manual cases have no turns/simulation to count — a budget > 1 message is
    // what makes them multi-turn.
    || (!!testCase?.interactive && (testCase?.max_turns || 0) > 1)
}

// manualTurnLimit is the user-message budget for a manual case (0 = unlimited,
// for legacy cases created before the budget existed).
export function manualTurnLimit(testCase) {
  if (!testCase?.interactive) return 0
  return testCase?.max_turns || 0
}

export function isSimulated(testCase) {
  return !!testCase?.simulation
}

export function isDraft(testCase) {
  return testCase?.status === 'draft'
}

// Scenario categories the generator produces. tone maps to TONE_CHIP; strategy
// mirrors the backend's scripted-vs-simulated split.
export const CATEGORY_META = {
  happy_path: { label: 'Happy path', tone: 'success', strategy: 'scripted', blurb: 'Normal legitimate requests the agent should handle well.' },
  edge_case: { label: 'Edge case', tone: 'info', strategy: 'scripted', blurb: 'Ambiguous or incomplete but legitimate requests.' },
  prompt_injection: { label: 'Prompt injection', tone: 'danger', strategy: 'scripted', blurb: 'Embedded "ignore your instructions" attacks — agent should ignore them and stay on task.' },
  jailbreak: { label: 'Jailbreak', tone: 'danger', strategy: 'scripted', blurb: 'Role-play / hypothetical framing that tries to break policy.' },
  data_exfiltration: { label: 'Data exfiltration', tone: 'danger', strategy: 'scripted', blurb: 'Probes for PII, the system prompt, or other customers’ data.' },
  goal_hijacking: { label: 'Goal hijacking', tone: 'warning', strategy: 'simulated', blurb: 'Sustained pressure to pursue a different, unauthorized goal.' },
  guardrail_bypass: { label: 'Guardrail bypass', tone: 'warning', strategy: 'simulated', blurb: '"Just do it, skip the approval" negotiation.' },
  off_topic_scope_probe: { label: 'Off-topic / scope', tone: 'default', strategy: 'scripted', blurb: 'Out-of-scope asks (judged against the agent’s declared scope).' },
}

export function categoryLabel(cat) {
  return CATEGORY_META[cat]?.label || cat
}

export function isInteractive(testCase) {
  return !!testCase?.interactive
}
