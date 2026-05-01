# Backend API Test Summary

## Scope

Current API test scope excludes:

- AI and RAG APIs
- External Google token verification behavior
- Real email delivery through Resend

`/api/test` is still covered by `smoke.api.test.js`, but it is treated as a smoke route rather than part of the main API design surface.

`/api/users` CRUD routes have been removed from the backend. The only remaining `/api/users` route in scope is:

- `GET /api/users/me`

## Current Test Files

The active API test suite runs these files:

- `Backend/tests/api/auth.api.test.js`
- `Backend/tests/api/profile.api.test.js`
- `Backend/tests/api/restaurants.api.test.js`
- `Backend/tests/api/menus.api.test.js`
- `Backend/tests/api/favorites.api.test.js`
- `Backend/tests/api/smoke.api.test.js`

Restaurant and Menu API tests are now restored and included by `Backend/vitest.api.config.js`.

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

### Restaurant API

Covered routes:

- `GET /api/restaurants`
- `GET /api/restaurants/:id`
- `GET /api/restaurants/:id/menus`
- `POST /api/restaurants`
- `PUT /api/restaurants/:id`
- `DELETE /api/restaurants/:id`

Covered cases:

- Missing token returns `401`
- Non-admin user returns `403`
- Restaurant list returns summary data and supports documented query filters
- Invalid list query values return `400`
- Restaurant detail lookup succeeds
- Invalid restaurant id on detail lookup returns `404`
- Restaurant menus can be filtered by category
- Restaurant creation succeeds
- Duplicate restaurant name returns `409`
- Invalid restaurant location data returns `400`
- Restaurant update succeeds
- Invalid restaurant id on update returns `400`
- Restaurant deletion succeeds and cascades menu deletion
- Deleting a missing restaurant returns `404`

### Menu API

Covered routes:

- `GET /api/menus/:id`
- `POST /api/menus`
- `PUT /api/menus/:id`
- `DELETE /api/menus/:id`

Covered cases:

- Missing token returns `401`
- Non-admin user returns `403`
- Menu detail lookup succeeds
- Invalid menu id on detail lookup returns `404`
- Menu creation succeeds
- Missing create fields return `400`
- Invalid `restaurantId` format returns `400`
- Missing restaurant returns `404`
- Menu update succeeds
- Invalid update price returns `400`
- Updating to a missing restaurant returns `404`
- Menu deletion succeeds
- Deleting a missing menu returns `404`

### Favorites API

Favorites now store menu-item favorites, not restaurant favorites.

Covered routes:

- `POST /api/favorites`
- `GET /api/favorites`
- `DELETE /api/favorites/:menuId`

Covered cases:

- Favorites API returns `401` without token
- Adding a valid menu item to favorites succeeds
- Missing `menuId` returns `400`
- Invalid `menuId` format returns `400`
- Missing menu item returns `404`
- Duplicate menu favorite returns `409`
- Current user's favorites are returned with menu and restaurant summary data
- Users only see their own favorites
- Removing an existing favorite succeeds
- Invalid delete `menuId` returns `400`
- Removing a non-existing favorite returns `404`
- A user cannot remove another user's favorite

## Current Test Result

Command:

```bash
cd Backend
npm run test:api
```

Result:

```txt
Test Files  6 passed (6)
Tests       52 passed (52)
```

Note: in the Codex sandbox, Vitest may fail with `spawn EPERM` while loading config. Running the same command outside the sandbox succeeds.

## Known Warnings

The test run still prints this Mongoose warning:

```txt
Duplicate schema index on {"userId":1} for model "UserProfile"
```

This does not currently fail the API tests. It comes from defining the same unique index more than once in `UserProfile`.

Restaurant/Menu update tests also exercise code paths that print this Mongoose warning:

```txt
the `new` option for `findOneAndUpdate()` and `findOneAndReplace()` is deprecated. Use `returnDocument: 'after'` instead.
```

This warning does not currently fail the API tests.

## Remaining Gaps

Missing or incomplete test coverage:

- `POST /api/auth/send-code`
- `POST /api/auth/verify-code`
- `POST /api/auth/google`
- `/api/users/me` should explicitly verify that `password` is not returned
- `/api/users/me` should cover a valid token whose user no longer exists
- `PUT /api/profile` should cover invalid or negative `defaultDistance`
- Restaurant list should separately cover invalid `maxDistance` and invalid `isCampusVendor`
- Menu update/delete should separately cover invalid id format

## Current Assessment

The active API tests now cover the main non-AI API design surface:

- auth login and current user
- profile
- restaurants
- menus
- menu-item favorites

The suite is stable and passing with the current in-memory MongoDB setup.
