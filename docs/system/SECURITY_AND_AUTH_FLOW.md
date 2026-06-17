# Security And Auth Flow

## Backend Auth

DRF defaults in `settings.py`:

```text
JWTAuthentication
IsAuthenticated
```

This makes API endpoints protected unless explicitly public through Djoser auth routes.

## Token Flow

```text
login form
  -> POST /auth/jwt/create/
  -> store access_token and refresh_token
  -> GET /auth/users/me/
  -> set AuthContext user
```

On API 401:

```text
apiClient response interceptor
  -> POST /auth/jwt/refresh/
  -> store new access_token
  -> retry original request once
  -> clear tokens and redirect if refresh fails
```

## User Data Isolation

Finance APIs query by `request.user`:

- transactions
- portfolio
- portfolio sales
- SIP plans
- recommendation sessions

Tests explicitly cover staff users not seeing other users' transactions.

## CORS

Allowed local origins:

- `http://localhost:5173`
- `http://127.0.0.1:5173`
- `http://localhost:5174`
- `http://127.0.0.1:5174`

## Secrets

`SECRET_KEY` defaults to an insecure local dev key if missing. `GEMINI_API_KEY` comes from `backend/.env`.

## Security Gaps

- No production `ALLOWED_HOSTS` shown beyond localhost.
- `DEBUG` defaults to true.
- Tokens are stored in `localStorage`, which is convenient but XSS-sensitive.
- No rate limiting on auth, receipt parsing, or AI endpoints.
- No object-level permission class abstraction; user scoping is implemented in each view.

