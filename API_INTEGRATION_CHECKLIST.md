# API Integration Checklist

Routes and response shapes below were verified against the existing Express route
mounts and controllers. Checkmarks indicate frontend integration is implemented.
All API paths use the configured `/api` base URL.

Copy `.env.example` to `.env` and set `VITE_API_BASE_URL`. Configure the backend
`CLIENT_ORIGIN` to the exact frontend origin, and use a consistent hostname for
the frontend and API so the backend's `SameSite=Lax` cookies remain available.

## Authentication

- [x] Citizen signup (`POST /auth/signup`), login, logout, and current profile (`GET /auth/me`).
- [x] Refresh (`POST /auth/refresh`) retries one time per request; concurrent 401 responses share one in-flight refresh.
- [x] Backend issues HttpOnly `accessToken` and `refreshToken` cookies; Axios sends credentialed requests and never persists tokens in browser storage.
- [x] 403 responses are surfaced without refresh; terminal 401 clears the local user session.

## Complaints

- [x] Submit (`POST /complaints`), scoped list (`GET /complaints`), and public tracking (`GET /complaints/track/:trackingId`).
- [x] Details and history (`GET /complaints/:id`, `GET /complaints/:id/history`); citizen rating (`POST /complaints/:id/rating`).
- [x] Assignment/status updates and resolution proof upload use the confirmed `PATCH`/`POST` routes.
- [x] Complaint/proof image uploads use multipart fields `images` and `proof`; ratings send `{ score, feedback }`.

## Staff and departments

- [x] Staff list, create, detail, profile update, and status actions use the mounted `/staff` routes.
- [x] Department list, detail, create, and update/deactivate actions use the mounted `/departments` routes.
- [ ] No Ward listing route is mounted; ward identifiers cannot be loaded from an API.

## Notifications, analytics, and SLA

- [x] Notifications list, unread count, mark-one/read-all, and delete use mounted recipient-scoped routes.
- [x] Role-scoped analytics use overview, monthly trends, department, ward, and SLA performance endpoints.
- [x] SLA rules are listed for authorized admins; Super Admin can create, edit, activate, and deactivate; SLA analytics show escalation totals.

## Verification

- [x] Frontend `npm test`, `npm run lint`, and production build.
- [x] Existing backend suite: 29 tests passed.
- [x] API client regression test covers concurrent 401 refresh, 403 handling, and multipart request bodies.
- [ ] End-to-end requests for each real role and live cookie/file flows; the backend/database was not running during this integration.
