# Forkcast

Forkcast is a retrieval-grounded AI food recommendation assistant for University of Auckland students. It helps users quickly decide what to eat or drink by recommending real menu items based on budget, cuisine, distance, and conversation context.

The goal is not to build a generic chatbot. Forkcast first retrieves real menu data, ranks matching candidates, and then generates a grounded response with structured recommendation cards.

## Overview

Students often need quick food decisions between classes, study sessions, and campus activities. Forkcast supports natural food questions such as:

- "What can I eat under $15?"
- "Find me a cheap drink near campus."
- "Can I get salad and lemon tea under $20?"
- "Not bubble tea. Show me something else."
- "Which option is better?"

Forkcast turns these messages into an agent workflow. It parses the user intent, retrieves menu candidates, ranks them, builds a response, checks grounding, and returns structured food recommendation cards in the frontend.

## Key Features

| Feature | Description |
|---|---|
| Retrieval-Grounded Recommendations | Forkcast retrieves real menu candidates before generating the final answer, which reduces unsupported food suggestions. |
| AI Agent Planning | The backend creates an action plan for each request, such as recommending food, recommending drinks, building combos, handling corrections, comparing options, or answering dataset count questions. |
| Hybrid Menu Retrieval | The retrieval layer combines query understanding, menu matching, budget filtering, cuisine matching, ranking scores, and distance signals. |
| Food and Drink Combo Builder | The assistant can recommend food + drink combinations under a user budget, such as salad and lemon tea under $20. |
| Correction-Aware Conversation | Forkcast can handle follow-up corrections, such as rejecting bubble tea and searching for a different drink type. |
| Distance-Aware Suggestions | When location data is available, recommendations can include distance labels, restaurant details, and map links. |
| Structured Recommendation Cards | Each recommendation can include dish name, price, restaurant, reason, image, map link, and distance. |
| Grounding Guard | The response is checked against retrieved menu candidates to reduce invented or unsupported claims. |
| Deterministic Fallback | If the LLM provider is unavailable, Forkcast can still return dataset-based recommendations. |
| Conversation and Preference Memory | The agent records conversation turns and user preference signals to support smoother follow-up interactions. |
| AI Evaluation Pipeline | The backend includes repeatable evaluation scripts for retrieval quality, reason quality, conversation usefulness, and final usefulness. |

## System Architecture

```mermaid
flowchart TD
    User[User Browser] --> Frontend[React + Vite Frontend]
    Frontend -->|REST API| Backend[Express Backend]

    Backend --> Routes[Routes and Controllers]
    Routes --> Agent[Forkcast Agent Runtime]

    Agent --> Planner[Planner]
    Agent --> Memory[Conversation and Preference Memory]
    Agent --> Guard[Grounding Guard]

    Planner --> Retriever[RAG Retriever]
    Retriever --> Parser[Query Parser]
    Retriever --> Fusion[Score Fusion and Ranking]
    Retriever --> Distance[Distance Calculator]

    Retriever --> Dataset[(MongoDB Dataset)]
    Dataset --> Restaurants[Restaurants]
    Dataset --> Menus[Menu Items]

    Agent --> LLM[DeepSeek Provider]
    Agent --> Fallback[Deterministic Fallback]

    LLM --> Composer[Response Composer]
    Fallback --> Composer
    Guard --> Composer

    Composer --> Cards[Structured Recommendation Cards]
    Cards --> Frontend
```

The frontend provides the chat interface, local chat sessions, recommendation cards, menu images, and user-facing navigation. The backend handles API routes, dataset loading, agent planning, retrieval, ranking, response generation, grounding checks, and memory persistence.

## AI Workflow

```mermaid
flowchart TD
    A[User Message] --> B[Build Agent Context]

    B --> B1[Recent Messages]
    B --> B2[Dataset Context]
    B --> B3[User Location When Available]

    B --> C[Planner]
    C --> C1[Parse Intent]
    C --> C2[Detect Budget]
    C --> C3[Detect Cuisine]
    C --> C4[Detect Food or Drink Request]
    C --> C5[Detect Correction or Comparison]

    C --> D[Action Decision]
    D --> D1[Recommend Food]
    D --> D2[Recommend Drink]
    D --> D3[Recommend Combo]
    D --> D4[Handle Correction]
    D --> D5[Compare Options]
    D --> D6[Explain Recommendation]
    D --> D7[Answer Dataset Count]

    D --> E[Retrieval Layer]
    E --> E1[Query Parser]
    E --> E2[Menu Retrieval]
    E --> E3[Keyword and Semantic Signals]
    E --> E4[Budget Filtering]
    E --> E5[Cuisine Matching]
    E --> E6[Distance Ranking]
    E --> E7[Score Fusion]

    E --> F[Candidate Builder]
    F --> F1[Top Menu Candidates]
    F --> F2[Combo Candidate]
    F --> F3[Supporting Evidence]

    F --> G[Generation Layer]
    G --> G1[DeepSeek Generation When Available]
    G --> G2[Deterministic Fallback When Unavailable]

    G --> H[Response Composer]
    H --> H1[Reply Text]
    H --> H2[Recommendation Cards]
    H --> H3[Price and Restaurant Details]
    H --> H4[Image and Map Links]

    H --> I[Grounding Guard]
    I --> I1[Check Against Retrieved Candidates]
    I --> I2[Reduce Unsupported Claims]

    I --> J[Save Memory]
    J --> J1[Conversation Memory]
    J --> J2[Preference Memory]

    J --> K[Frontend Chat UI]
```

Forkcast uses an agent-style workflow instead of sending every message directly to the LLM. The planner decides which action should be taken. The retrieval layer then searches and ranks real menu candidates. The generation layer only receives retrieved candidates as grounding evidence. After that, the response composer builds the final user-facing answer and recommendation cards.

This workflow keeps the assistant practical. It can answer with natural language, but the recommendation source still comes from the menu dataset.

## How the AI Agent Works

The backend starts by building an agent context from the request. This context includes the user message, recent messages, dataset information, and optional location data.

The planner then chooses an action type. Current action types include food recommendation, drink recommendation, combo recommendation, correction handling, comparison, explanation, clarification, dataset count, and fallback response.

After planning, the retrieval layer searches the available menu data. It uses query parsing, budget constraints, cuisine signals, food and drink terms, excluded terms, distance signals, and ranking fusion. For combo requests, the combo builder searches for a food item and a drink item that fit the user's budget.

When the DeepSeek provider is available, Forkcast generates a natural response from the retrieved candidates. When it is unavailable, the deterministic fallback still returns structured recommendations from the dataset. This makes the AI assistant more stable during demos and tests.

Finally, the grounding guard checks whether the response matches the retrieved candidates. The agent also saves conversation and preference memory so later turns can respond more naturally.

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, React Router, Axios, CSS |
| Backend | Node.js, Express, ESM modules |
| Database | MongoDB, Mongoose |
| AI Provider | DeepSeek provider with deterministic fallback |
| Retrieval | RAG-style menu retrieval, query parsing, ranking fusion, distance calculation |
| Testing | Vitest, integration fixtures, AI evaluation runner |

## Running the Project

Start the backend:

```bash
cd Backend
npm install
npm run dev
```

Start the frontend:

```bash
cd Frontend
npm install
npm run dev
```

The backend exposes the food assistant API through Express. The frontend runs with Vite and connects to the backend API for chat and recommendation data.

## Testing and Evaluation

The testing commands below match the current `package.json` scripts and test setup.

### Backend AI Evaluation

Run the rule-based AI evaluation:

```bash
cd Backend
npm install
npm run eval:ai
```

This runs the food AI evaluation dataset and reports scores for retrieval quality, reason quality, conversation usefulness, and final usefulness.

Save the latest evaluation report:

```bash
npm run eval:ai:save
```

Compare saved evaluation reports:

```bash
npm run eval:ai:compare
```

### Backend Integration Tests

Run the real AI integration test suite:

```bash
cd Backend
npm install
npm run test:ai:real
```

The integration tests cover query understanding, retrieval accuracy, response behavior, resilience, data accuracy, and the agent chat flow.

Run the same integration tests in watch mode:

```bash
npm run test:ai:real:watch
```

### Backend Unit Tests

The project includes unit tests for the agent planner and grounding guard. They can be run directly with Vitest:

```bash
cd Backend
npm install
npx vitest run tests/unit
```

### Frontend Build Check

Check whether the frontend production build works:

```bash
cd Frontend
npm install
npm run build
```

### Frontend Lint Check

Run the frontend lint check:

```bash
npm run lint
```

### Optional Menu Image Check

This command checks menu image mapping. It requires the menu image list and generated image assets to exist in the frontend public folder.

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
