# Architecture

StreetPaws Connect is a single-page React application backed by an Express JSON API and MongoDB through Mongoose.

```mermaid
flowchart LR
  Browser[React browser app] -->|HTTP-only cookies + CSRF header| API[Express API]
  API --> Auth[Authentication and authorization]
  API --> Services[Report, workflow, storage, and audit services]
  Auth --> Mongo[(MongoDB)]
  Services --> Mongo
  Services --> Mail[SMTP provider]
  Services --> Images[Cloudinary in production / local files in development]
  Browser -->|Map tiles| OSM[OpenStreetMap]
```

## Request flow

1. The browser calls the API through Axios. In local development, Vite proxies `/api` to `http://localhost:5000`.
2. Authenticated sessions use HTTP-only access and refresh cookies. Unsafe cookie-authenticated requests also send the CSRF cookie value in `X-CSRF-Token`.
3. Express applies security headers, exact-origin CORS, request IDs/logging, rate limits, JSON/form parsing, cookie parsing, CSRF validation, and then API routes.
4. Routes authenticate and authorize roles, validate request data with Zod, and call controllers.
5. Controllers coordinate Mongoose models and service-layer report, workflow, image-storage, email, and audit operations.
6. API successes use `{ "success": true, "data": ... }`; errors use `{ "success": false, "error": { "code": "...", "message": "..." } }`.

## Repository map

| Path | Responsibility |
| --- | --- |
| `src/App.jsx` | Client routes, lazy page loading, query-client provider |
| `src/components/` | Shared layout, authentication forms, reporting, volunteer, and admin UI |
| `src/context/` and `src/hooks/` | Session state and reusable React Query hooks |
| `src/lib/` | Axios API client and query-client configuration |
| `server/index.js` | Environment loading, database connection, HTTP server lifecycle |
| `server/app.js` | Express middleware and API router |
| `server/routes/` | HTTP methods, authentication, role gates, and request validation wiring |
| `server/controllers/` | HTTP request/response orchestration |
| `server/services/` | Report workflows, volunteer assignment, email, image storage, and audit |
| `server/models/` | Mongoose schemas, indexes, and relations |
| `server/validation/` | Zod request schemas |
| `server/middleware/` | CSRF, authentication, security headers, rate limits, request logging, errors, uploads |
| `server/tests/` | Node.js backend and API tests |
| `src/**/*.test.jsx` and `src/**/*.test.js` | Vitest frontend/component and API-client tests |

The browser's role routes improve navigation but do not grant access by themselves. The API checks authentication, role, ownership, assignment, and status transitions independently.
