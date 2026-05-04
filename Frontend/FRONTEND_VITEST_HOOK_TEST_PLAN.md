# Forkcast Frontend Vitest and Hook Test Plan

## Scope

This batch adds tests for the 15 priority areas discussed after the clean-code refactor. The goal is to protect the highest-risk frontend logic without changing the visual UX.

## Test groups added

### P0 Hook tests

1. `useChatPage.test.jsx`
   - Guest localStorage sessions
   - Broken localStorage fallback
   - New chat creation
   - Send message success path
   - Send message failure path
   - Homepage search context auto-run
   - Guest clear sessions
   - Logged-in remote delete behavior

2. `useAssistantReply.test.jsx`
   - Pending reply labels
   - Chat API payload
   - Structured assistant reply mapping
   - Backend conversation id update
   - Safe error reply
   - Loading and pending state lifecycle

3. `useMongoConversations.test.jsx`
   - Guest no-op behavior
   - Logged-in conversation loading
   - Backend conversation mapping
   - Restore conversation by id
   - Refresh on conversation update event

4. `useAuth.test.jsx`
   - Initial auth load from localStorage
   - Login state update
   - Logout state clear
   - Refresh success and failure
   - Auth sync event

### P0 Component tests

5. `RecommendationCard.test.jsx`
   - Dish, price, tags, body and map link rendering
   - Favorite action
   - Delete action
   - Saving state
   - Good match / Not for me feedback
   - Feedback error toast

6. `PageChatMessages.test.jsx`
   - Welcome state
   - Suggestion click
   - User and assistant message rendering
   - Structured recommendation card rendering
   - Pending reply rendering
   - Guest favorite redirect
   - Logged-in favorite save

7. `QuickDecisionBar.test.jsx`
   - Category, budget, distance rendering
   - Category update
   - Budget update
   - Distance menu selection
   - Pick for me navigation state and prompt

### P1 Route and page tests

8. `ProtectedRoute.test.jsx`
   - Loading state
   - Guest redirect
   - Authenticated access

9. `AdminRoute.test.jsx`
   - Refresh current user before access decision
   - Loading state
   - Guest redirect
   - Normal user redirect
   - Admin access

10. `Login.test.jsx`
   - Empty form validation
   - Password login success
   - Password login failure
   - Forgot password link
   - Google login success
   - Google login failure
   - Already-authenticated redirect

11. `Register.test.jsx`
   - Verification code request
   - Required registration validation
   - Normal user / admin role selection
   - Admin setup code visibility
   - Normal user registration
   - Admin registration
   - API error handling

12. `ForgotPassword.test.jsx`
   - Send reset code
   - Move to reset step
   - Password mismatch validation
   - Successful reset
   - Back-to-login navigation
   - Resend code
   - API error handling

13. `Favorites.test.jsx`
   - Guest empty/sign-in state
   - Favorite card rendering
   - Filter chip behavior
   - Remove favorite
   - Ask Forkcast navigation
   - Loading error state

14. `Preferences.test.jsx`
   - Profile loading
   - Edit-mode guard
   - Food toggle
   - Budget change
   - Distance change
   - Save preferences payload
   - Reset to defaults
   - Profile load error

15. `Feedback.test.jsx`
   - Quick tag append
   - Recommendation signal append
   - Rating selection
   - Feedback type selection
   - Empty submit validation
   - Successful submit and form clear
   - Submit error

## Run order

```bash
npm install
npm run lint
npm run test
npm run build
npm run test:e2e
```

## Notes

- The tests mock network services and route navigation. This keeps them fast and stable.
- Full backend integration is still covered by Playwright and manual deployment regression checks.
- The next useful addition is an E2E flow for Homepage -> Chat -> Recommendation -> Favorite.
