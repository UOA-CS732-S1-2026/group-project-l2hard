# Backend API Testing Work Summary

## Scope

Current API testing scope excludes:

- AI and RAG APIs
- `/api/test`
- `/api/users` CRUD routes
- Restaurant & Menu module tests for now

The Restaurant & Menu test files are still kept in the repository, but their contents have been cleared:

- `Backend/tests/api/restaurants.api.test.js`
- `Backend/tests/api/menus.api.test.js`

Because empty `.test.js` files make Vitest fail with `No test suite found`, they are excluded in:

- `Backend/vitest.api.config.js`

## Current Test Files

The active API test suite currently runs these files:

- `Backend/tests/api/auth.api.test.js`
- `Backend/tests/api/profile.api.test.js`
- `Backend/tests/api/favorites.api.test.js`
- `Backend/tests/api/smoke.api.test.js`

`smoke.api.test.js` still exists and runs, but `/api/test` is treated as a special case and is not part of the main API design coverage discussion.

## Covered Areas

### Auth API

Covered routes:

- `POST /api/auth/login`
- `GET /api/users/me`

Covered cases:

- Login succeeds with valid email and password
- Login returns `400` when required fields are missing
- Login returns `401` when the password is invalid
- `/api/users/me` returns `401` without token
- `/api/users/me` returns current user with a valid token
- `/api/users/me` returns `401` with invalid token

### Profile API

Covered routes:

- `GET /api/profile`
- `PUT /api/profile`

Covered cases:

- Profile API returns `401` without token
- First `GET /api/profile` creates and returns a default profile
- `PUT /api/profile` updates preferences and numeric settings
- Invalid `preferredCuisine` type returns `400`
- Invalid `favoriteFoodCategories` type returns `400`
- Negative `defaultBudget` returns `400`

### Favorites API

Covered routes:

- `POST /api/favorites`
- `GET /api/favorites`
- `DELETE /api/favorites/:restaurantId`

Covered cases:

- Favorites API returns `401` without token
- Adding a valid restaurant to favorites succeeds
- Missing `restaurantId` returns `400`
- Invalid `restaurantId` format returns `400`
- Missing restaurant returns `404`
- Duplicate favorite returns `409`
- Current user's favorites are returned with restaurant summary
- Removing an existing favorite succeeds
- Removing a non-existing favorite returns `404`

## Current Test Result

Command:

```bash
cd Backend
npm run test:api
```

Result:

```txt
Test Files  4 passed (4)
Tests       22 passed (22)
```

Note: in the Codex sandbox, Vitest may fail with `spawn EPERM` while loading config. Running the same command outside the sandbox succeeds.

## Known Warnings

The test run still prints this Mongoose warning:

```txt
Duplicate schema index on {"userId":1} for model "UserProfile"
```

This does not currently fail the API tests. It comes from defining the same unique index more than once in `UserProfile`.

## Remaining Gaps

The current tests cover the core login, current-user, profile, and favorites flows, but they do not yet cover every non-Restaurant/Menu API in `api_design.md`.

Missing or incomplete test coverage:

- `POST /api/auth/send-code`
- `POST /api/auth/verify-code`
- `POST /api/auth/google`
- `/api/users/me` should explicitly verify that `password` is not returned
- `/api/users/me` should cover a valid token whose user no longer exists
- `PUT /api/profile` should cover invalid or negative `defaultDistance`
- `GET /api/favorites` should cover an empty favorites list
- `GET /api/favorites` should verify that users only see their own favorites
- `DELETE /api/favorites/:restaurantId` should cover invalid `restaurantId`
- `DELETE /api/favorites/:restaurantId` should verify that a user cannot remove another user's favorite

## Current Assessment

The active API tests are stable and passing after excluding the cleared Restaurant & Menu test files.

They are enough for a basic regression check of:

- login
- current user
- profile
- favorites

They are not yet complete enough to claim full coverage of all non-Restaurant/Menu APIs described in `api_design.md`, mainly because the email verification registration flow and Google login are still untested.
