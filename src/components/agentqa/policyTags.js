// Policy-coverage tags — the link between a Policy Hub rule and the agent tests
// it enforces on.
//
// These MUST mirror the backend binder (services/policy_enforcement.go):
//   clause:4.2  (also accepts clause:clause-4.2, Track A's format)
//   rule:REFUND-24H-FULL
// Anything else on a test (arch:, snapshot:, …) is unrelated and preserved.

const SECTION_RE = /\d+(?:\.\d+)*/

/** Section a rule enforces, e.g. "4.2" — from its config.clause. */
export function sectionOfRule(rule) {
  const raw = String(rule?.config?.clause ?? '')
  return raw.match(SECTION_RE)?.[0] || ''
}

/** Human label for a rule chip, e.g. "REFUND-24H-FULL §4.2". */
export function ruleLabel(rule) {
  const sec = sectionOfRule(rule)
  return sec ? `${rule.rule_key} §${sec}` : rule.rule_key || 'rule'
}

/** The tags that bind a test to this rule (both forms — rule: binds, clause: also drives impact analysis). */
export function tagsForRule(rule) {
  const out = []
  if (rule?.rule_key) out.push(`rule:${rule.rule_key}`)
  const sec = sectionOfRule(rule)
  if (sec) out.push(`clause:${sec}`)
  return out
}

function isPolicyTag(tag) {
  return typeof tag === 'string' && (tag.startsWith('rule:') || tag.startsWith('clause:'))
}

/** Does this test's tag list bind the given rule? (same logic as the Go binder) */
export function isBound(tags, rule) {
  const list = tags || []
  if (rule?.rule_key && list.includes(`rule:${rule.rule_key}`)) return true
  const sec = sectionOfRule(rule)
  if (!sec) return false
  return list.some((t) => typeof t === 'string' && t.startsWith('clause:') && t.match(SECTION_RE)?.[0] === sec)
}

/**
 * Rebuild a test's scenario_tags so it covers exactly `rules`, preserving every
 * non-policy tag (arch:, snapshot:, free-form labels).
 */
export function withRuleTags(existingTags, rules) {
  const kept = (existingTags || []).filter((t) => !isPolicyTag(t))
  const added = new Set()
  for (const r of rules || []) for (const t of tagsForRule(r)) added.add(t)
  return [...kept, ...added]
}

/** Add one rule's tags to a test (idempotent). */
export function addRuleTags(existingTags, rule) {
  const set = new Set(existingTags || [])
  for (const t of tagsForRule(rule)) set.add(t)
  return [...set]
}

/**
 * Remove one rule's binding. The clause: tag is only dropped when no other
 * selected rule still needs it — callers that manage a full selection should
 * prefer withRuleTags().
 */
export function removeRuleTags(existingTags, rule) {
  const sec = sectionOfRule(rule)
  return (existingTags || []).filter((t) => {
    if (t === `rule:${rule.rule_key}`) return false
    if (sec && typeof t === 'string' && t.startsWith('clause:') && t.match(SECTION_RE)?.[0] === sec) return false
    return true
  })
}

/** Only rules that actually enforce (active) are worth binding in the UI. */
export function isEnforcing(rule) {
  return rule?.status === 'active'
}
