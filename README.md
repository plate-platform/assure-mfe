# Assure MFE - Test Automation Platform

A micro-frontend for the Plate test automation platform. Provides comprehensive test project management, test suite organization, AI-powered test generation, and autonomous test execution capabilities.

## Features

- **Test Project Management**: Create, view, and manage test projects
- **Test Suite Organization**: Group test cases into logical suites
- **Test Case Execution**: Run tests locally, headless, or in the cloud
- **AI Test Generation**: Generate tests using natural language prompts
- **Autonomous AI Execution**: Let AI discover and execute test scenarios
- **Live Browser Sessions**: Watch tests run in real-time with VNC streaming
- **Test Run History**: Track execution history with detailed results

## Tech Stack

- **Vue 3** with Composition API (`<script setup>`)
- **Vite** with Module Federation for MFE architecture
- **TailwindCSS** for styling (matching shell theme)
- **Heroicons** for icons
- **HeadlessUI** for accessible modal components

## Project Structure

```
src/
├── components/
│   ├── common/           # Reusable UI components
│   │   ├── Badge.vue
│   │   ├── Button.vue
│   │   ├── Card.vue
│   │   ├── EmptyState.vue
│   │   ├── LoadingSpinner.vue
│   │   ├── PageHeader.vue
│   │   ├── SearchInput.vue
│   │   └── StatusBadge.vue
│   └── TokenGate.vue     # Authentication wrapper
├── router/
│   └── index.js          # Vue Router configuration
├── services/
│   └── assureApi.js      # Backend API client
├── views/
│   ├── DashboardView.vue       # Landing page
│   ├── TestProjectsView.vue    # Project listing
│   └── TestProjectDetailView.vue # Full project management
├── App.vue               # Root component with layout
├── main.js               # Entry point
└── style.css             # Global styles with Tailwind
```

## Development

### Prerequisites

- Node.js 18+
- npm or yarn
- Assure backend running on port 8085

### Setup

```bash
# Install dependencies
npm install

# Start development server
npm run dev
```

The MFE runs on **http://localhost:3003** by default.

### Build

```bash
npm run build
```

## Integration with Shell

This MFE can run:

1. **Standalone Mode**: Direct access at `http://localhost:3003` with its own navigation and TokenGate authentication
2. **Embedded in Shell**: Loaded via Module Federation, inherits shell's authentication token and theme

### Module Federation Exports

- `./AssureApp` - Full application with routing
- `./DashboardView` - Dashboard component only
- `./TestProjectsView` - Test projects list component
- `./TestProjectDetailView` - Project detail component

## API Configuration

The MFE connects to the Assure backend at `http://localhost:8085`. Authentication is handled via:

1. **Shell Token**: `window.__PLATE_AUTH_TOKEN__` (when embedded)
2. **localStorage**: `plate_auth_token` (standalone mode)
3. **OAuth PKCE**: Login via Authentik (standalone mode)

## Theming

Uses TailwindCSS with shell-compatible color palette:
- **Primary**: Blue (`sky` shades)
- **Secondary**: Purple (`violet` shades)
- **Neutral**: Slate
- **Success**: Emerald
- **Error**: Red

Dark mode is supported via the `.dark` class on `<html>`.

