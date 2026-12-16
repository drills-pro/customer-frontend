---
name: auth-zitadel
description: Use when touching login, signup, tokens, the OIDC client in src/shared/auth/manager.ts or src/modules/auth/, or when /v1/me returns 401 or empty profile.
---

# Zitadel auth contract

Flow: `AuthProvider` (`src/modules/auth/context.tsx`) exposes `signIn`, `signUp` and `signOut`, calling `manager.signinRedirect` /
`signoutRedirect` from `src/shared/auth/manager.ts`. The `UserManager` is configured from `cfg` (`src/config.ts`):
`VITE_ZITADEL_ISSUER` (default `https://auth.drills.pro`), `VITE_ZITADEL_CLIENT_ID` and `VITE_ZITADEL_PROJECT_ID`
(default `395337035725930916`). It is code + PKCE, with redirect `<origin>/auth/callback` and post-logout `<origin>/login`;
signup is the same redirect with `prompt=create`.

Callback: `CallbackPage` (`src/modules/auth/pages/AuthPages.tsx`) calls `finishLogin()`, which memoizes
`manager.signinCallback()` so React StrictMode's double effect does not consume the single-use code. It then routes to
`return_to` when it is a validated in-app path, else `/`.

Token and 401s: `getToken()` (`src/shared/auth/manager.ts`) returns the access token only while the stored session is not
expired; `src/shared/api/client.ts` sends it as `Authorization: Bearer`. `automaticSilentRenew` is false: tokens live minutes,
and a 401 from a query or mutation is handled once by `createQueryClient`'s `onUnauthorized` in `src/shared/api/query.ts`,
which drops the session and sends the user to login. There is no `Profile`/`expire()` component or manual renew; add
`offline_access` + renew only if short sessions become a problem.

Zitadel app (same project as core-api, `core-api/config/prod.yaml` `zitadel.project_id`; config is the default project id in
`src/config.ts`): User Agent/SPA, PKCE, auth token type **JWT**, redirect `<origin>/auth/callback`, post-logout
`<origin>/login`, for `https://app.drills.pro` and `http://localhost:5173`. Self-registration must be on for signup.

Why each piece exists:

- Scope `openid profile email urn:zitadel:iam:org:project:id:${cfg.projectId}:aud` puts the project in `aud`; core-api
  (`core-api/app/core/auth.py`) rejects tokens without it.
- Opaque tokens fail core-api's JWT decode. 401 with "invalid token" means the app's token type or the audience scope.
- `/v1/me` fills email/name from Zitadel userinfo when the token lacks them; `tenants: []` is a valid new user
  (`POST /v1/tenants` needs a verified email).

Debug: decode the stored token (`sessionStorage`, key `oidc.user:<issuer>:<client_id>`) and check `iss`, `aud`, `exp`.
