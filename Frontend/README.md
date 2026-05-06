# Forkcast Frontend

This is the React + Vite frontend for Forkcast. It provides the homepage food discovery flow, AI chat interface, authentication screens, user food hub pages, feedback page, and admin portal.

## Main Pages

| Route | Page |
|---|---|
| `/` | Homepage with category, budget, walking-time, and offer filters. |
| `/chat` | AI chat interface with recommendation cards and chat sessions. |
| `/login` | Login page. |
| `/register` | Registration and email verification page. |
| `/forgot-password` | Password reset page. |
| `/dashboard` | Protected dashboard page. |
| `/preferences` | Protected food preference settings. |
| `/favorites` | Protected saved favourite menu items. |
| `/history` | Protected saved conversation history. |
| `/feedback` | Feedback submission page. |
| `/our-story` | Project story page. |
| `/admin` | Admin dashboard. |
| `/admin/restaurants` | Admin restaurant management. |
| `/admin/menus` | Admin menu management. |
| `/admin/feedback` | Admin feedback management. |

## Frontend Features

- Responsive site navigation with mobile drawer support.
- Guest chat sessions stored locally.
- Logged-in chat sessions restored from backend conversations.
- Recommendation cards with menu images, prices, reasons, restaurants, map links, and favourite actions.
- Protected routes for dashboard, preferences, favourites, and history.
- Admin-only routes for management pages.
- Toast notifications for user actions.
- Shared API client with optional JWT auth headers.

## Environment

Create `Frontend/.env` for local API configuration when the backend is not served from the same origin:

```env
VITE_API_BASE_URL=http://localhost:3000
```

If `VITE_API_BASE_URL` is empty, API requests use the current origin.

## Scripts

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Build for production:

```bash
npm run build
```

Preview the production build:

```bash
npm run preview
```

Run lint:

```bash
npm run lint
```

Run unit tests:

```bash
npm run test
```

Run unit tests in watch mode:

```bash
npm run test:watch
```

Run Playwright end-to-end tests:

```bash
npm run test:e2e
```

Run all frontend checks:

```bash
npm run test:all
```

Check menu image mappings:

```bash
npm run check:menu-images
```

## Key Directories

```text
src
|-- component
|-- context
|-- features
|-- hooks
|-- pages
|-- routes
|-- services
|-- tests
`-- utils
```

## API Layer

Frontend API calls are centralized under `src/services`. The shared `apiClient` builds request URLs from `VITE_API_BASE_URL` and adds JWT auth headers when an endpoint requires authentication.
