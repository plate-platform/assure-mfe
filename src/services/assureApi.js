// Assure API Service
// Handles all API calls to the assure backend with authentication

class AssureAPI {
  constructor() {
    this.config = window.__ASSURE_CONFIG__ || window.__PLATE_CONFIG__ || {}
    this.baseURL = this.config.ASSURE_API_URL || 'http://localhost:8085/api/v1'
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

    if (token) {
      headers['Authorization'] = `Bearer ${token}`
    }

    // Support AbortSignal for request cancellation
    const fetchOptions = { ...options, headers }
    if (options.signal) {
      fetchOptions.signal = options.signal
    }

    try {
      const response = await fetch(url, fetchOptions)

      if (!response.ok) {
        const error = await response.json().catch(() => ({ error: response.statusText }))
        throw new Error(error.error || error.detail || `Request failed: ${response.status}`)
      }

      // Handle empty responses (DELETE operations)
      const text = await response.text()
      if (!text) return null
      return JSON.parse(text)
    } catch (error) {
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

  async runTestSuite(id, browserType = 'local') {
    return this.request(`/test-suites/${id}/run`, {
      method: 'POST',
      body: JSON.stringify({ browser_type: browserType }),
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

  async executeTestCase(id, browserType = 'local') {
    return this.request(`/test-cases/${id}/execute`, {
      method: 'POST',
      body: JSON.stringify({ browser_type: browserType }),
    })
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

  // ===== AI Operations =====
  async generateTest(data) {
    return this.request('/generate-test', {
      method: 'POST',
      body: JSON.stringify(data),
    })
  }

  async analyzeApp(url, projectId) {
    return this.request('/analyze-app', {
      method: 'POST',
      body: JSON.stringify({ url, project_id: projectId }),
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
}

// Export singleton instance
export const assureApi = new AssureAPI()
export default assureApi
