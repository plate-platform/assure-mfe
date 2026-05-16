# assure-mfe — OSS / Enterprise audit (Plan 03 Phase 2e)

This file tags every `src/` file as **OSS**, **Enterprise**, or **Mixed**, and
records the `<ExtensionSlot>` seams introduced in Phase 2e.

Phase 2e is **non-destructive**: the enterprise UI still ships inline, gated by
the `INLINE_ENTERPRISE_UI` build flag (`src/config/featureFlags.js`). The
physical extraction of the Enterprise / Mixed parts into `assure-enterprise-mfe`
happens in **Phase 2f**.

## Extension slots added

| Slot name | Location | Enterprise content |
|---|---|---|
| `assure.test-case.actions` | `views/TestProjectDetailView.vue` — suite test-case toolbar | "Generate with AI" button + modal |
| `assure.test-run.tabs` | `views/TestProjectDetailView.vue` — expanded run detail | Cost tab (Browserbase + AI token spend) |
| `assure.sidebar.sections` | `App.vue` — standalone nav bar | Knowledge Base nav item |
| `assure.test-step.actions` | `components/StepEditor.vue` — toolbar (`scope: 'toolbar'`) and failed-step banner (`scope: 'failed-step'`) | Recorder, element picker |
| `assure.test-step.badges` | `components/StepEditor.vue` — per-step, before the metadata-banner chain | AI-healed badge |

Slots always render — they are simply empty in an OSS deployment with no
enterprise MFE loaded. The `context` prop carries the data an enterprise
extension needs (`suite`, `run`, `step`, `replaySessionId`, `scope`, …).

## File tags

### OSS — stays in `assure-mfe`

| File | Notes |
|---|---|
| `main.js` | bootstrap |
| `App.vue` | MFE shell; hosts `assure.sidebar.sections` slot |
| `router/index.js` | routes for OSS views |
| `style.css` | styling |
| `views/DashboardView.vue` | project list/create dashboard |
| `views/TestProjectsView.vue` | project CRUD |
| `components/CodeWorkspace.vue` | Playwright code workspace/export |
| `components/MonacoEditor.vue` | editor primitive |
| `components/FileTreeNode.vue` | file tree primitive |
| `components/VariablesPanel.vue` | variables & environments |
| `components/TokenGate.vue` | standalone-mode auth |
| `components/HelloWorld.vue` | scaffold leftover (dead — candidate for deletion) |
| `components/common/*` | UI primitives (Button, Card, Badge, …) |
| `composables/usePermissions.js` | RBAC helper |
| `config/featureFlags.js` | **new** — `INLINE_ENTERPRISE_UI` flag |

### Mixed — OSS core with enterprise sections (split in Phase 2f)

| File | OSS part | Enterprise part |
|---|---|---|
| `views/TestProjectDetailView.vue` | suites, test-case CRUD, run history, manual test creation | "Generate with AI" button + `showGenerateModal` modal + `prepareGenerateTest` / `generateTest` handlers; "AI Generated Tests" suite seeding |
| `components/StepEditor.vue` | step list, add/edit/delete, replay, variables | recorder (`openRecordModal`, `startRecording`, `stopRecording`, recording panel, Record URL modal), element picker (`startPickElement`, `pollPickElement`, picking-mode indicator), AI-healed badge |
| `services/assureApi.js` | Projects, Suites, Cases, Import, Variables/Environments, Test Runs, Workspace runner, SSE | `// ===== AI Operations =====` (`generateTest`), `// ===== Element Picker =====` (`startPickElement` / `pollPickElement` / `stopPickElement`), `startRecording` / `startRecordingOnSession`, browser-session helpers |

### Enterprise — moves wholesale to `assure-enterprise-mfe` in Phase 2f

None today — the enterprise functionality is currently embedded inside the
Mixed files above rather than living in dedicated files. Phase 2f extracts it
into standalone components (AI generate modal, recorder panel, picker overlay,
cost tab, knowledge-base view) that register against the slots.

## Not gated this phase (notes for Phase 2f)

- `StepEditor.vue` also has `ai_expanded` and `agent_suggestion_pending`
  metadata banners in the same chain as the AI-healed badge. They were left
  un-gated because they only render when an AI backend has set those step
  metadata flags — which never happens in an OSS deployment. Phase 2f should
  fold them into the enterprise step-badges extension for cleanliness.
- The `showGenerateModal` modal markup in `TestProjectDetailView.vue` is left
  in place (unreachable when the gated button is hidden). Phase 2f moves it out
  entirely.
