// Plan 03 Phase 2e/2f — OSS/Enterprise UI seam.
//
// Named <ExtensionSlot> mount points (assure.test-case.actions,
// assure.project-header.actions, assure.test-step.actions, etc.) are how the
// enterprise overlay (assure-enterprise-mfe) contributes AI/recorder/picker/
// cost UI into the OSS shell. The slots always render; in an OSS-only
// deployment they're simply empty.
//
// INLINE_ENTERPRISE_UI is a transitional escape hatch for the *legacy* inline
// AI buttons that still live in assure-mfe templates (the per-suite "Generate
// with AI" button, AI-healed badges, etc.). Phase 2f physically deletes them;
// until then this flag keeps the code path reachable.
//
//   false (default) — inline legacy AI/recorder/picker/cost affordances are
//                     hidden. OSS-only deployments see no AI features.
//                     Enterprise content arrives via the <ExtensionSlot>s.
//   true            — re-enable the legacy inline UI. Useful for OSS
//                     deployments that still configure raw API keys and want
//                     the old buttons back, or for migration debugging.
//                     Set VITE_ASSURE_INLINE_ENTERPRISE_UI=true at build time.
export const INLINE_ENTERPRISE_UI =
  import.meta.env.VITE_ASSURE_INLINE_ENTERPRISE_UI === 'true'
