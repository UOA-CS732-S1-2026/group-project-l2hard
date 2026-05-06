# Forkcast

Forkcast is a campus food recommendation web app for University of Auckland students. It combines a React frontend, an Express/MongoDB backend, and a retrieval-grounded AI assistant that recommends real menu items from the project dataset.

The current product is more than a chatbot. Users can browse campus food options from the homepage, ask Forkcast for food and drink recommendations, save favourites, manage preferences, review chat history, submit feedback, and use admin tools to manage restaurants, menus, and feedback.

## Overview

Forkcast helps students make quick food decisions around campus. It supports natural questions such as:

- "What can I eat under $15?"
- "Find me a cheap drink near campus."
- "Can I get salad and lemon tea under $20?"
- "Not bubble tea. Show me something else."
- "Which option is better?"

For AI chat requests, Forkcast first retrieves matching menu items from the dataset, ranks candidates using budget, category, cuisine, distance, and conversation context, then returns a grounded response with structured recommendation cards.

## Current Features

| Area | What is implemented |
|---|---|
| Homepage Discovery | Browse recommended menu offers by category, budget, walking time, and price sorting. |
| AI Food Chat | Ask natural-language food and drink questions and receive grounded recommendations. |
| Structured Recommendation Cards | Cards include dish names, prices, restaurants, reasons, images, map links, and distance labels when available. |
| Guest and Logged-In Chat Sessions | Guest chats are stored locally. Logged-in users can save and restore conversations from MongoDB. |
| User Authentication | Email/password registration, login, password reset, Google login support, JWT auth, and protected routes. |
| Preferences | Users can save preferred food categories, default budget, and walking time. These preferences are used by the backend when available. |
| Favourites | Logged-in users can save and remove menu favourites from homepage and recommendation cards. |
| History | Logged-in users can review previous AI conversations, continue a conversation, or delete history entries. |
| Feedback | Users can submit feedback for the team to review. |
| Admin Portal | Admin users can view dashboard metrics and manage restaurants, menus, and feedback. |
| Retrieval-Grounded AI | The backend uses query parsing, retrieval, ranking, combo building, deterministic fallback, and grounding checks. |
| AI Evaluation | Backend evaluation scripts measure retrieval quality, reason quality, conversation usefulness, and final usefulness. |

## Application Routes

| Route | Purpose |
|---|---|
| `/` | Homepage food discovery and quick recommendation filters. |
| `/chat` | Forkcast AI chat interface. |
| `/login` | User login. |
| `/register` | Email verification and registration. |
| `/forgot-password` | Password reset flow. |
| `/dashboard` | Protected user dashboard. |
| `/preferences` | Protected food preference settings. |
| `/favorites` | Protected saved favourite menu items. |
| `/history` | Protected conversation history. |
| `/feedback` | Feedback submission page. |
| `/our-story` | Project story page. |
| `/admin` | Admin dashboard and management pages. |

## User-End Flow

```mermaid
flowchart TD
    Entry[Open Forkcast] --> Home[Homepage Discovery]
    Home --> QuickFilters[Choose category, budget, walking time, and sorting]
    Home --> AskAI[Ask Forkcast]
    QuickFilters --> Offers[Browse recommendation cards]
    Offers --> SaveFavorite{Signed in?}
    SaveFavorite -->|Yes| Favorites[Save favourite menu items]
    SaveFavorite -->|No| LoginPrompt[Prompt to log in]
    LoginPrompt --> Login[Login or Register]
    Login --> Dashboard[User Dashboard]
    Dashboard --> Preferences[Set food preferences]
    Dashboard --> Favorites
    Dashboard --> History[Review chat history]

    AskAI --> Chat[AI Chat]
    Chat --> Context[Use message, preferences, budget, distance, and optional location]
    Context --> Recommendations[Return grounded menu recommendations]
    Recommendations --> Cards[View cards with price, restaurant, reason, image, map link, and favourite action]
    Cards --> Continue[Ask follow-up, compare options, correct constraints, or request another pick]
    Continue --> Chat

    Home --> Feedback[Submit feedback]
    Dashboard --> Feedback

    AdminLogin[Admin login] --> Admin[Admin portal]
    Admin --> ManageRestaurants[Manage restaurants]
    Admin --> ManageMenus[Manage menus]
    Admin --> ReviewFeedback[Review feedback]
```

## System Architecture

```mermaid
flowchart TD
    User[User Browser] --> Frontend[React + Vite Frontend]
    Frontend -->|REST API| Backend[Express Backend]

    Backend --> Routes[API Routes and Controllers]
    Routes --> Auth[Auth, Profile, Favorites, Feedback, Admin]
    Routes --> Agent[Forkcast Agent Runtime]
    Routes --> Dataset[Menu and Restaurant APIs]

    Agent --> Planner[Planner]
    Agent --> Retriever[RAG Retriever]
    Agent --> Memory[Conversation and Preference Memory]
    Agent --> Guard[Grounding Guard]

    Retriever --> Parser[Query Parser]
    Retriever --> Ranking[Score Fusion and Ranking]
    Retriever --> Distance[Distance Calculator]

    Dataset --> Mongo[(MongoDB)]
    Memory --> Mongo
    Auth --> Mongo

    Agent --> LLM[DeepSeek Provider]
    Agent --> Fallback[Deterministic Fallback]

    LLM --> Composer[Response Composer]
    Fallback --> Composer
    Guard --> Composer

    Composer --> Cards[Recommendation Cards]
    Cards --> Frontend
```

## AI Workflow

Forkcast uses an agent-style workflow instead of sending every user message directly to the LLM.

1. Build request context from the latest message, recent messages, dataset information, saved preferences, and optional user location.
2. Create an action plan, such as food recommendation, drink recommendation, combo recommendation, correction handling, comparison, explanation, clarification, dataset count, or fallback response.
3. Retrieve real menu candidates from the dataset using query parsing, budget constraints, food and drink terms, excluded terms, cuisine signals, semantic signals, and distance ranking.
4. Generate a response from retrieved candidates when the DeepSeek provider is available.
5. Fall back to deterministic dataset-based recommendations when the provider is unavailable.
6. Run grounding checks against retrieved candidates.
7. Save conversation and preference memory for logged-in users.
8. Return reply text and structured recommendation cards to the frontend.

This keeps the assistant practical: the generated text can be conversational, but the recommendations still come from known menu data.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS, lucide-react, Fetch API |
| Backend | Node.js, Express 5, ESM modules |
| Database | MongoDB, Mongoose |
| Auth | JWT, bcryptjs, Google OAuth support |
| AI Provider | DeepSeek provider with deterministic fallback |
| Retrieval | RAG-style menu retrieval, query parsing, ranking fusion, distance calculation |
| Testing | Vitest, Supertest, Playwright, Testing Library, AI evaluation runner |

## Project Structure

```text
.
|-- Backend
|   |-- src
|   |   |-- controllers
|   |   |-- models
|   |   |-- routes
|   |   |-- services
|   |   `-- server.js
|   |-- tests
|   |-- eval
|   `-- package.json
|-- Frontend
|   |-- src
|   |   |-- component
|   |   |-- context
|   |   |-- features
|   |   |-- hooks
|   |   |-- pages
|   |   |-- routes
|   |   `-- services
|   `-- package.json
`-- package.json
```

## Environment Setup

Backend configuration is read from `Backend/.env`. Start from `Backend/.env.example` and fill in values for local development.

Important backend variables:

```env
PORT=3000
JWT_SECRET="your_local_secret"
CLIENT_ORIGIN="http://localhost:5173"
CORS_ORIGINS=""
MONGODB_URI="mongodb://localhost:27017/forkcast"
DEEPSEEK_API_KEY=""
DEEPSEEK_MODEL=deepseek-chat
DEEPSEEK_API_BASE=https://api.deepseek.com/chat/completions
RESEND_API_KEY=""
RESEND_FROM_EMAIL="Forkcast <noreply@example.com>"
GOOGLE_CLIENT_ID=""
```

Frontend API configuration is controlled by `VITE_API_BASE_URL`. For local development, create `Frontend/.env` if needed:

```env
VITE_API_BASE_URL=http://localhost:3000
```

If `VITE_API_BASE_URL` is empty, frontend requests use the current origin.

## Running the Project

Install dependencies from each app folder:

```bash
cd Backend
npm install

cd ../Frontend
npm install
```

Start the backend:

```bash
cd Backend
npm run dev
```

Start the frontend in another terminal:

```bash
cd Frontend
npm run dev
```

The backend exposes APIs under `/api`. The frontend runs through Vite, usually at `http://localhost:5173`.

Root-level convenience scripts are also available:

```bash
npm run backend
npm run frontend
npm run build
npm run lint
npm run test:ai:real
```

## Backend API Areas

| API Area | Base Path |
|---|---|
| Auth | `/api/auth` |
| Current User | `/api/users` |
| AI Chat | `/api/ai` |
| RAG Debugging | `/api/rag` |
| Menus | `/api/menus` |
| Restaurants | `/api/restaurants` |
| Profile | `/api/profile` |
| Favourites | `/api/favorites` |
| Conversations | `/api/conversations` |
| Feedback | `/api/feedback` |
| Admin | `/api/admin` |

## Testing and Evaluation

Run frontend unit tests:

```bash
cd Frontend
npm run test
```

Run frontend build:

```bash
cd Frontend
npm run build
```

Run frontend lint:

```bash
cd Frontend
npm run lint
```

Run frontend end-to-end tests:

```bash
cd Frontend
npm run test:e2e
```

Run backend API tests:

```bash
cd Backend
npm run test:api
```

Run backend AI integration tests:

```bash
cd Backend
npm run test:ai:real
```

Run AI evaluation:

```bash
cd Backend
npm run eval:ai
npm run eval:ai:save
npm run eval:ai:compare
```

Check menu image mappings:

```bash
cd Frontend
npm run check:menu-images
```

## Team

- Runyu Han _(rhan637@aucklanduni.ac.nz)_
- Jiayi He _(hjia058@aucklanduni.ac.nz)_
- Alan Ho _(mho225@aucklanduni.ac.nz)_
- Kehan Li _(kli682@aucklanduni.ac.nz)_
- Zhenyu Luo _(zluo596@aucklanduni.ac.nz)_
- Yuxin Wu _(ywu394@aucklanduni.ac.nz)_
