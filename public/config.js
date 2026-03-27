// Assure MFE Configuration
// This file is loaded before the app starts and can be replaced via ConfigMap in Kubernetes
window.__ASSURE_CONFIG__ = {
  // Application
  APP_TITLE: 'Assure',
  APP_DESCRIPTION: 'Test automation and quality assurance management',

  // Authentication (for standalone mode - OAuth2 Authorization Code with PKCE)
  // Using same client as shell to avoid token audience issues when embedded
  AUTH_ENABLED: false,
  AUTH_AUTHORITY: 'https://authentik.konsolit.org/application/o/plate-local/',
  AUTH_CLIENT_ID: 'LL5SrnhX42gRML23o1DWpn9d09IWUIMKcPZXhtmt',
  AUTH_REDIRECT_URI: 'http://localhost:3003/',
  AUTH_POST_LOGOUT_REDIRECT_URI: 'http://localhost:3003/',
  AUTH_SCOPE: 'openid profile email',

  // API Endpoint
  ASSURE_API_URL: 'http://localhost:8085/api/v1',

  // Features
  ENABLE_DARK_MODE: true,

  // Network and refresh intervals (in milliseconds)
  REQUEST_TIMEOUT_MS: 12000,
  REFRESH_INTERVAL: 30000, // 30 seconds
}
