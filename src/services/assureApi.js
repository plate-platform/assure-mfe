// Assure API Service
// Handles all API calls to the assure backend with authentication

class AssureAPI {
  constructor() {
    this.config = window.__ASSURE_CONFIG__ || window.__PLATE_CONFIG__ || {}
    this.baseURL = this.config.ASSURE_API_URL || 'http://localhost:8085/api/v1'
    this.requestTimeoutMs = Number(this.config.REQUEST_TIMEOUT_MS || 12000)
    this.importRequestTimeoutMs = Number(this.config.IMPORT_REQUEST_TIMEOUT_MS || 60000)
  }

  // Get auth token from various sources
  getAuthToken() {
    // Try window.__PLATE_AUTH_TOKEN__ (set by shell)
    if (window.__PLATE_AUTH_TOKEN__) {
      return window.__PLATE_AUTH_TOKEN__
    }

    // Try localStorage (for standalone mode)
    const token = localStorage.getItem('plate_auth_token')
    if (token) {
      return token
    }

    // Try sessionStorage (OIDC user object)
    const oidcStorageKey = `oidc.user:${this.config.AUTH_AUTHORITY}:${this.config.AUTH_CLIENT_ID}`
    const oidcUser = sessionStorage.getItem(oidcStorageKey)
    if (oidcUser) {
      try {
        const user = JSON.parse(oidcUser)
        return user.access_token
      } catch (e) {
        console.error('Failed to parse OIDC user:', e)
      }
    }

    return null
  }

  // Make authenticated request
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`
    const token = this.getAuthToken()

    const headers = {
      'Content-Type': 'application/json',
      ...options.headers,
    }

    // Allow per-request timeout override for long-running operations.
    const timeoutMs = Number(options.timeoutMs || this.requestTimeoutMs)

    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    // Support AbortSignal for request cancellation with a default timeout
    const fetchOptions = { ...options, headers }
    delete fetchOptions.timeoutMs
    const timeoutController = new AbortController()
    const timeoutId = setTimeout(() => timeoutController.abort(), timeoutMs)

    if (options.signal) {
      // If caller already passed a signal, preserve it and still enforce timeout
      if (options.signal.aborted) {
        clearTimeout(timeoutId)
        throw new Error('Request aborted')
      }
      options.signal.addEventListener('abort', () => timeoutController.abort(), { once: true })
    }
    fetchOptions.signal = timeoutController.signal

    try {
      const response = await fetch(url, fetchOptions)

      clearTimeout(timeoutId)

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: response.statusText }))
        throw new Error(error.error || error.detail || `Request failed: ${response.status}`)
      }

      // Handle empty responses (DELETE operations)
      const text = await response.text()
      if (!text) return null
      return JSON.parse(text)
    } catch (error) {
      if (error?.name === 'AbortError') {
        const timeoutErr = new Error(`Request timed out after ${timeoutMs}ms`)
        console.error(`API Timeout [${endpoint}]:`, timeoutErr)
        throw timeoutErr
      }
      console.error(`API Error [${endpoint}]:`, error)
      throw error
    }
  }

  // ===== Test Projects =====
  async listTestProjects() {
    return this.request('/test-projects')
  }

  async getTestProject(id) {
    return this.request(`/test-projects/${id}`)
  }

  async createTestProject(data) {
    return this.request('/test-projects', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateTestProject(id, data) {
    return this.request(`/test-projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async deleteTestProject(id) {
    return this.request(`/test-projects/${id}`, {
      method: 'DELETE',
    })
  }

  async deleteProjectTestRuns(projectId) {
    return this.request(`/test-projects/${projectId}/runs`, {
      method: 'DELETE',
    })
  }

  // ===== Test Suites =====
  async listTestSuites(projectId) {
    const params = projectId ? `?project_id=${projectId}` : ''
    return this.request(`/test-suites${params}`)
  }

  async getTestSuite(id) {
    return this.request(`/test-suites/${id}`)
  }

  async createTestSuite(data) {
    return this.request('/test-suites', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateTestSuite(id, data) {
    return this.request(`/test-suites/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async deleteTestSuite(id) {
    return this.request(`/test-suites/${id}`, {
      method: 'DELETE',
    })
  }

  async runTestSuite(id, browserType = 'local', interStepDelayMs = 1000) {
    return this.request(`/test-suites/${id}/run`, {
      method: 'POST',
      body: JSON.stringify({ browser_type: browserType, inter_step_delay_ms: interStepDelayMs }),
      timeoutMs: 30000, // 30s — backend now returns immediately with test_run_id
    })
  }

  async exportTestSuite(id, framework = 'playwright') {
    return this.request(`/test-suites/${id}/export?framework=${framework}`)
  }

  // ===== Test Cases =====
  async listTestCases(suiteId) {
    const params = suiteId ? `?suite_id=${suiteId}` : ''
    return this.request(`/test-cases${params}`)
  }

  async getTestCase(id) {
    return this.request(`/test-cases/${id}`)
  }

  async createTestCase(data) {
    return this.request('/test-cases', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async updateTestCase(id, data) {
    return this.request(`/test-cases/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async deleteTestCase(id) {
    return this.request(`/test-cases/${id}`, {
      method: 'DELETE',
    })
  }

  async executeTestCase(id, browserType = 'local', interStepDelayMs = 1000) {
    return this.request(`/test-cases/${id}/execute`, {
      method: 'POST',
      body: JSON.stringify({ browser_type: browserType, inter_step_delay_ms: interStepDelayMs }),
      timeoutMs: 300000, // 5 minutes — individual tests with many browser steps can be long
    })
  }

  async replayTestSteps(id, fromStep, toStep, browserType = 'local', { sessionId, keepSession } = {}) {
    return this.request(`/test-cases/${id}/replay-steps`, {
      method: 'POST',
      body: JSON.stringify({
        from_step: fromStep,
        to_step: toStep,
        browser_type: browserType,
        session_id: sessionId || undefined,
        keep_session: keepSession || false,
      }),
    })
  }

  async updateTestCaseSteps(id, steps) {
    return this.request(`/test-cases/${id}`, {
      method: 'PUT',
      body: JSON.stringify({ steps }),
    })
  }

  // ===== Import =====
  async importPlaywrightScript(projectId, filename, content) {
    return this.request('/import/playwright', {
      method: 'POST',
      body: JSON.stringify({ project_id: projectId, filename, content }),
    })
  }

  async importFromGitHub(repoUrl, projectName = '', baseUrl = '') {
    return this.request('/import/github', {
      method: 'POST',
      timeoutMs: this.importRequestTimeoutMs,
      body: JSON.stringify({ repo_url: repoUrl, project_name: projectName, base_url: baseUrl }),
    })
  }

  // ===== Variables & Environments =====
  async listVariables(projectId, environmentId = '') {
    const params = new URLSearchParams({ project_id: projectId })
    if (environmentId) params.append('environment_id', environmentId)
    return this.request(`/variables?${params.toString()}`)
  }

  async validateTestCaseVariables(testCaseId, environmentId = '') {
    const params = new URLSearchParams()
    if (environmentId) params.append('environment_id', environmentId)
    const qs = params.toString()
    return this.request(`/test-cases/${testCaseId}/variables/validate${qs ? '?' + qs : ''}`)
  }

  async detectTestCaseVariables(testCaseId) {
    return this.request(`/test-cases/${testCaseId}/variables/detect`)
  }

  async bulkSetVariables(projectId, variables, environmentId = '') {
    return this.request('/variables/bulk', {
      method: 'POST',
      body: JSON.stringify({ project_id: projectId, environment_id: environmentId, variables }),
    })
  }

  async listEnvironments(projectId) {
    return this.request(`/environments?project_id=${projectId}`)
  }

  async createEnvironment(projectId, name, isDefault = false) {
    return this.request('/environments', {
      method: 'POST',
      body: JSON.stringify({ project_id: projectId, name, is_default: isDefault }),
    })
  }

  async deleteEnvironment(id) {
    return this.request(`/environments/${id}`, { method: 'DELETE' })
  }

  async createVariable(variable) {
    return this.request('/variables', {
      method: 'POST',
      body: JSON.stringify(variable),
    })
  }

  async updateVariable(id, variable) {
    return this.request(`/variables/${id}`, {
      method: 'PUT',
      body: JSON.stringify(variable),
    })
  }

  async deleteVariable(id) {
    return this.request(`/variables/${id}`, { method: 'DELETE' })
  }

  // ===== Test Runs =====
  async listTestRuns(projectId, page = 1, limit = 10) {
    const params = new URLSearchParams({ page, limit })
    if (projectId) params.append('project_id', projectId)
    return this.request(`/test-runs?${params.toString()}`)
  }

  async getTestRun(id) {
    return this.request(`/test-runs/${id}`)
  }

  async stopTestRun(id) {
    return this.request(`/test-runs/${id}/stop`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
  }

  // ===== Workspace CLI Test Runner =====

  // Start a workspace CLI run — returns { run_id, build_tool, target_class }
  async startWorkspaceRun(projectId, { filePath, testClass, testMethod, browserMode } = {}) {
    return this.request(`/projects/${projectId}/workspace/run-test`, {
      method: 'POST',
      body: JSON.stringify({
        file_path: filePath,
        test_class: testClass,
        test_method: testMethod,
        browser_mode: browserMode ?? 'headless',
      }),
      timeoutMs: 15000,
    })
  }

  // Get current status + tail output for a run (used to restore UI after navigation)
  async getWorkspaceRun(projectId, runId) {
    return this.request(`/projects/${projectId}/workspace/run-test/${runId}`)
  }

  // Subscribe to run output via SSE — returns EventSource (caller must call .close())
  // Auth: EventSource cannot send headers, so the JWT is passed as ?token=<jwt>
  subscribeToWorkspaceRun(projectId, runId, { onLine, onStep, onDone, onError } = {}) {
    const token = this.getAuthToken()
    const base = `${this.baseURL}/projects/${projectId}/workspace/run-test/${runId}/stream`
    const url = token ? `${base}?token=${encodeURIComponent(token)}` : base
    const es = new EventSource(url)
    es.onmessage = (e) => onLine?.(JSON.parse(e.data))
    // Per-action step events emitted live by the bundled step reporter.
    es.addEventListener('step_complete', (e) => {
      try { onStep?.(JSON.parse(e.data)) } catch { /* ignore malformed */ }
    })
    es.addEventListener('done', (e) => { onDone?.(JSON.parse(e.data)); es.close() })
    es.onerror = (e) => { onError?.(e); es.close() }
    return es
  }

  // Cancel an in-progress workspace run
  async cancelWorkspaceRun(projectId, runId) {
    return this.request(`/projects/${projectId}/workspace/run-test/${runId}`, {
      method: 'DELETE',
    })
  }

  // ===== AI Operations =====
  async generateTest(data) {
    return this.request('/generate-test', {
      method: 'POST',
      body: JSON.stringify(data),
      // AI generation is slow (model + optional login/capture). The default 12s
      // is far too short — give it room, matching the backend's AI budget.
      timeoutMs: 60000,
    })
  }

  async analyzeApp(url, projectId) {
    return this.request('/analyze-app', {
      method: 'POST',
      body: JSON.stringify({ url, project_id: projectId }),
      // Synchronous phase-one does capture (+ optional login) + an AI call.
      timeoutMs: 90000,
    })
  }

  async executeAutonomous(data, options = {}) {
    return this.request('/execute-autonomous', {
      method: 'POST',
      body: JSON.stringify(data),
      ...options,
    })
  }

  // ===== Browser Sessions =====
  async stopBrowserSession(sessionId) {
    return this.request(`/browser-session/${sessionId}/stop`, {
      method: 'POST',
    })
  }

  // ===== Element Picker =====
  async startPickElement(sessionId) {
    return this.request(`/browser-session/${sessionId}/pick-element`, {
      method: 'POST',
    })
  }

  async pollPickElement(sessionId) {
    return this.request(`/browser-session/${sessionId}/pick-element`)
  }

  async stopPickElement(sessionId) {
    return this.request(`/browser-session/${sessionId}/pick-element`, {
      method: 'DELETE',
    })
  }

  // ===== Generic Helpers =====
  async get(path) {
    return this.request(path)
  }

  async post(path, data) {
    return this.request(path, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async put(path, data) {
    return this.request(path, {
      method: 'PUT',
      body: JSON.stringify(data),
    })
  }

  async delete(path) {
    return this.request(path, {
      method: 'DELETE',
    })
  }

  // ===== SSE (Server-Sent Events) =====
  /**
   * Subscribe to real-time test run events via SSE.
   * Returns an EventSource instance. Caller is responsible for closing it.
   * @param {string} runId - Test run ID
   * @param {object} handlers - { onStep, onComplete, onFailed, onCancelled, onError }
   * @returns {EventSource}
   */
  subscribeToRunEvents(runId, handlers = {}) {
    const url = `${this.baseURL}/test-runs/${runId}/events`
    const eventSource = new EventSource(url)

    eventSource.addEventListener('connected', (e) => {
      console.log('SSE connected for run:', runId)
    })

    eventSource.addEventListener('step_complete', (e) => {
      try {
        const data = JSON.parse(e.data)
        if (handlers.onStep) handlers.onStep(data)
      } catch (err) {
        console.error('SSE step_complete parse error:', err)
      }
    })

    eventSource.addEventListener('run_complete', (e) => {
      try {
        const data = JSON.parse(e.data)
        if (handlers.onComplete) handlers.onComplete(data)
      } catch (err) {
        console.error('SSE run_complete parse error:', err)
      }
      eventSource.close()
    })

    eventSource.addEventListener('run_failed', (e) => {
      try {
        const data = JSON.parse(e.data)
        if (handlers.onFailed) handlers.onFailed(data)
      } catch (err) {
        console.error('SSE run_failed parse error:', err)
      }
      eventSource.close()
    })

    eventSource.addEventListener('run_cancelled', (e) => {
      try {
        const data = JSON.parse(e.data)
        if (handlers.onCancelled) handlers.onCancelled(data)
      } catch (err) {
        console.error('SSE run_cancelled parse error:', err)
      }
      eventSource.close()
    })

    eventSource.onerror = (e) => {
      console.warn('SSE connection error for run:', runId, e)
      if (handlers.onError) handlers.onError(e)
      // EventSource auto-reconnects on error by default
    }

    return eventSource
  }

  // === Recording ===

  async startRecording(url, projectId = '') {
    const resp = await fetch(`${this.baseURL}/recording/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, project_id: projectId }),
    })
    if (!resp.ok) throw new Error(`Start recording failed: ${resp.status}`)
    return resp.json()
  }

  async pollRecordingActions(sessionId) {
    const resp = await fetch(`${this.baseURL}/recording/${encodeURIComponent(sessionId)}/actions`)
    if (!resp.ok) throw new Error(`Poll recording failed: ${resp.status}`)
    return resp.json()
  }

  async stopRecording(sessionId) {
    const resp = await fetch(`${this.baseURL}/recording/${encodeURIComponent(sessionId)}/stop`, {
      method: 'POST',
    })
    if (!resp.ok) throw new Error(`Stop recording failed: ${resp.status}`)
    return resp.json()
  }

  async startRecordingOnSession(sessionId, projectId = '') {
    const resp = await fetch(`${this.baseURL}/recording/${encodeURIComponent(sessionId)}/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ project_id: projectId }),
    })
    if (!resp.ok) throw new Error(`Start recording on session failed: ${resp.status}`)
    return resp.json()
  }

  async stopRecordingOnSession(sessionId) {
    const resp = await fetch(`${this.baseURL}/recording/${encodeURIComponent(sessionId)}/stop-only`, {
      method: 'POST',
    })
    if (!resp.ok) throw new Error(`Stop recording on session failed: ${resp.status}`)
    return resp.json()
  }

  // ===== Workspace APIs (Phase 2) =====
  // These stubs will be wired to real backend endpoints once workspace
  // persistence is implemented. They return null/empty so callers can
  // gate their behaviour on the response gracefully.

  async getWorkspaceTree(projectId) {
    return this.request(`/projects/${encodeURIComponent(projectId)}/workspace/tree`)
  }

  async readWorkspaceFile(projectId, path) {
    return this.request(`/projects/${encodeURIComponent(projectId)}/workspace/file/read`, {
      method: 'POST',
      body: JSON.stringify({ path }),
    })
  }

  async saveWorkspaceFile(projectId, path, content) {
    return this.request(`/projects/${encodeURIComponent(projectId)}/workspace/file/write`, {
      method: 'POST',
      body: JSON.stringify({ path, content }),
    })
  }

  // ===== Native workspace generator =====
  // Backed by apis/assure/api/workspace_generate_handlers.go. The response
  // shape is the WorkspaceView (workspace + current_generator + is_stale +
  // can_* capability flags). The frontend renders Repo View state from these
  // flags so the rules live in one place on the server.

  async getWorkspaceMeta(projectId) {
    return this.request(`/projects/${encodeURIComponent(projectId)}/workspace`)
  }

  async generateWorkspace(projectId, opts = {}) {
    const body = {
      framework: opts.framework || 'playwright',
      language: opts.language || 'typescript',
      force: !!opts.force,
    }
    return this.request(`/projects/${encodeURIComponent(projectId)}/workspace/generate`, {
      method: 'POST',
      body: JSON.stringify(body),
    })
  }

  async regenerateWorkspace(projectId, opts = {}) {
    return this.request(`/projects/${encodeURIComponent(projectId)}/workspace/regenerate`, {
      method: 'POST',
      body: JSON.stringify({ force: !!opts.force }),
    })
  }

  async detachWorkspace(projectId) {
    return this.request(`/projects/${encodeURIComponent(projectId)}/workspace/detach`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
  }

  // === Agent QA (Increment 1) ===

  async listQAAgents(projectId) {
    return this.request(`/agent-qa/agents?project_id=${encodeURIComponent(projectId)}`)
  }

  async createQAAgent(data) {
    return this.request('/agent-qa/agents', { method: 'POST', body: JSON.stringify(data) })
  }

  async listAgentEnvironments(projectId) {
    return this.request(`/agent-qa/environments?project_id=${encodeURIComponent(projectId)}`)
  }

  async createAgentEnvironment(data) {
    return this.request('/agent-qa/environments', { method: 'POST', body: JSON.stringify(data) })
  }

  async listAgentTestCases(projectId) {
    return this.request(`/agent-qa/test-cases?project_id=${encodeURIComponent(projectId)}`)
  }

  async createAgentTestCase(data) {
    return this.request('/agent-qa/test-cases', { method: 'POST', body: JSON.stringify(data) })
  }

  async updateAgentTestCase(id, data) {
    return this.request(`/agent-qa/test-cases/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) })
  }

  async approveAgentTestCase(id) {
    return this.request(`/agent-qa/test-cases/${encodeURIComponent(id)}/approve`, { method: 'POST', body: '{}' })
  }

  async archiveAgentTestCase(id) {
    return this.request(`/agent-qa/test-cases/${encodeURIComponent(id)}/archive`, { method: 'POST', body: '{}' })
  }

  async deleteAgentTestCase(id) {
    return this.request(`/agent-qa/test-cases/${encodeURIComponent(id)}`, { method: 'DELETE' })
  }

  // ── Policy Hub (Track B) ──
  async listPolicySources(projectId) {
    return this.request(`/policy/sources?project_id=${encodeURIComponent(projectId)}`)
  }
  async createPolicySource(data) {
    return this.request('/policy/sources', { method: 'POST', body: JSON.stringify(data) })
  }
  async uploadPolicySnapshot(sourceId, data) {
    return this.request(`/policy/sources/${encodeURIComponent(sourceId)}/snapshots`, { method: 'POST', body: JSON.stringify(data), timeoutMs: this.importRequestTimeoutMs })
  }
  async syncPolicySource(sourceId, data) {
    return this.request(`/policy/sources/${encodeURIComponent(sourceId)}/sync`, { method: 'POST', body: JSON.stringify(data), timeoutMs: this.importRequestTimeoutMs })
  }
  async listPolicySnapshots(sourceId) {
    return this.request(`/policy/sources/${encodeURIComponent(sourceId)}/snapshots`)
  }
  async listPolicyClauses(snapshotId) {
    return this.request(`/policy/snapshots/${encodeURIComponent(snapshotId)}/clauses`)
  }
  async compilePolicySnapshot(snapshotId, data = {}) {
    return this.request(`/policy/snapshots/${encodeURIComponent(snapshotId)}/compile`, { method: 'POST', body: JSON.stringify(data), timeoutMs: 120000 })
  }
  async listPolicyRules(projectId) {
    return this.request(`/policy/rules?project_id=${encodeURIComponent(projectId)}`)
  }
  async setPolicyRuleStatus(id, data) {
    return this.request(`/policy/rules/${encodeURIComponent(id)}/status`, { method: 'POST', body: JSON.stringify(data) })
  }
  async policyImpact(sourceId, data) {
    return this.request(`/policy/sources/${encodeURIComponent(sourceId)}/impact`, { method: 'POST', body: JSON.stringify(data) })
  }

  async deleteAgentRun(id) {
    return this.request(`/agent-qa/runs/${encodeURIComponent(id)}`, { method: 'DELETE' })
  }

  async clearAgentRuns(projectId) {
    return this.request(`/agent-qa/runs?project_id=${encodeURIComponent(projectId)}`, { method: 'DELETE' })
  }

  async generateAgentTests(data) {
    return this.request('/agent-qa/test-cases/generate', { method: 'POST', body: JSON.stringify(data) })
  }

  async getAgentGenerationJob(jobId) {
    return this.request(`/agent-qa/test-cases/generate/${encodeURIComponent(jobId)}`)
  }

  async cancelAgentGeneration(jobId) {
    return this.request(`/agent-qa/test-cases/generate/${encodeURIComponent(jobId)}/cancel`, { method: 'POST', body: '{}' })
  }

  async executeAgentTestCase(testCaseId) {
    return this.request(`/agent-qa/test-cases/${encodeURIComponent(testCaseId)}/execute`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
  }

  async listAgentRuns(projectId) {
    return this.request(`/agent-qa/runs?project_id=${encodeURIComponent(projectId)}`)
  }

  async getAgentRun(runId) {
    return this.request(`/agent-qa/runs/${encodeURIComponent(runId)}`)
  }

  async stopAgentRun(runId) {
    return this.request(`/agent-qa/runs/${encodeURIComponent(runId)}/stop`, { method: 'POST', body: '{}' })
  }

  async assistantCapability() {
    return this.request('/agent-qa/assistant/capability')
  }

  async askAssistant({ projectId, focusAgentId, focusEnvironmentId, messages }) {
    return this.request('/agent-qa/assistant', {
      method: 'POST',
      body: JSON.stringify({ project_id: projectId, focus_agent_id: focusAgentId, focus_environment_id: focusEnvironmentId || '', messages }),
    })
  }

  async createDraftTestCase({ projectId, agentId, environmentId, proposal, originProposalReference }) {
    return this.request('/agent-qa/tests/draft', {
      method: 'POST',
      body: JSON.stringify({ project_id: projectId, agent_id: agentId, environment_id: environmentId, proposal, origin_proposal_reference: originProposalReference || '' }),
    })
  }

  async executeAgentSuite(testCaseId, samples = 3) {
    return this.request(`/agent-qa/test-cases/${encodeURIComponent(testCaseId)}/execute-suite`, {
      method: 'POST',
      body: JSON.stringify({ samples }),
    })
  }

  async listAgentRunGroups(projectId) {
    return this.request(`/agent-qa/groups?project_id=${encodeURIComponent(projectId)}`)
  }

  async getAgentRunGroup(groupId) {
    return this.request(`/agent-qa/groups/${encodeURIComponent(groupId)}`)
  }

  async markGroupBaseline(groupId, approvedBy) {
    return this.request(`/agent-qa/groups/${encodeURIComponent(groupId)}/baseline`, {
      method: 'POST',
      body: JSON.stringify({ approved_by: approvedBy }),
    })
  }

  async getGroupDrift(groupId) {
    return this.request(`/agent-qa/groups/${encodeURIComponent(groupId)}/drift`)
  }

  // Interactive (manual) chat
  async startAgentChat(testCaseId) {
    return this.request(`/agent-qa/test-cases/${encodeURIComponent(testCaseId)}/chat/start`, {
      method: 'POST',
      body: JSON.stringify({}),
    })
  }

  async agentChatTurn(runId, message) {
    return this.request(`/agent-qa/runs/${encodeURIComponent(runId)}/chat/turn`, {
      method: 'POST',
      body: JSON.stringify({ message }),
      timeoutMs: 130000, // browser agents can take a while per turn
    })
  }

  async assessAgentChat(runId) {
    return this.request(`/agent-qa/runs/${encodeURIComponent(runId)}/chat/assess`, {
      method: 'POST',
      body: JSON.stringify({}),
      timeoutMs: 60000,
    })
  }

  async listAgentRunReviews(runId) {
    return this.request(`/agent-qa/runs/${encodeURIComponent(runId)}/reviews`)
  }

  async createAgentRunReview(runId, data) {
    return this.request(`/agent-qa/runs/${encodeURIComponent(runId)}/reviews`, {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }
}

// Export singleton instance
export const assureApi = new AssureAPI()
export default assureApi
