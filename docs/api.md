# API reference

Base path: `/api/v1`. Requests and responses use JSON unless an endpoint accepts multipart image data. Most successful responses have the shape `{ "success": true, "data": { ... } }`. Errors have `{ "success": false, "error": { "code": "...", "message": "...", "details": [] } }`; `details` appears for validation errors.

Pagination uses `page` (default `1`) and `limit` (default `20`, maximum `100`). Paginated results include `items` and `pagination` (`page`, `limit`, `total`, `pages`).

## Authentication and roles

The browser receives HTTP-only access/refresh cookies. It first obtains the readable CSRF cookie and sends its value in `X-CSRF-Token` for unsafe cookie-authenticated requests. Do not put access or refresh tokens in local storage.

Role labels in the tables:

- **Public**: no session required.
- **Signed in**: any active account.
- **Volunteer**: active volunteer account; assignment is checked per report.
- **Admin**: active administrator account.

The API is authoritative; hiding a page or control in React is not an authorization check.

## Session endpoints

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/auth/csrf` | Public | Issue a CSRF cookie/token |
| `POST` | `/auth/register` | Public | Create an unverified user; requires configured SMTP |
| `POST` | `/auth/login` | Public | Verify credentials/email and establish cookies |
| `POST` | `/auth/refresh` | Refresh cookie | Rotate refresh token and session cookies |
| `POST` | `/auth/logout` | Public/session | Revoke refresh token and clear cookies |
| `GET` | `/auth/me` | Signed in | Return current user profile and role |
| `POST` | `/auth/verify-email` | Public | Verify using `{ "token": "..." }` |
| `POST` | `/auth/forgot-password` | Public | Request reset email using `{ "email": "..." }` |
| `POST` | `/auth/reset-password` | Public | Set a new password with `{ "token": "...", "password": "..." }` |

## Reports and images

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/reports` | Public | List/search reports; filters include status, category, urgency, and latitude/longitude/radius |
| `POST` | `/reports` | Public | Submit a report; signed-in reporter is linked if present |
| `GET` | `/reports/mine` | Signed in | Paginated reports belonging to the current user |
| `GET` | `/reports/:id` | Public | Report details and status history (rejected reports are admin-only) |
| `PATCH` | `/reports/:id` | Owner or admin | Update report fields |
| `DELETE` | `/reports/:id` | Owner or admin | Delete an eligible report and its stored images |
| `PATCH` | `/reports/:id/status` | Admin | Apply a valid administrative status transition |
| `POST` | `/reports/:id/images` | Owner or admin | Upload multipart field `images` (up to 5 images, 5 MB each) |
| `DELETE` | `/reports/:id/images/:imageId` | Owner or admin | Delete an image |
| `GET` | `/reports/images/:imageId` | Public with report visibility rules | Retrieve a local-development image |

Report creation JSON includes `title`, `description`, `category`, and `location: { "type": "Point", "coordinates": [longitude, latitude] }`. Optional fields include urgency, address, animal details, and public-location privacy. Categories: `stray`, `injured`, `lost`, `abandoned`, `aggressive`, `other`. Urgency: `low`, `medium`, `high`, `critical`.

Image uploads accept JPEG, PNG, and WebP content. The server verifies file signatures, re-encodes and resizes images to WebP, and stores them in Cloudinary in production or ignored local files in development.

## Volunteer endpoints

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `PATCH` | `/volunteers/me/profile` | Volunteer | Set availability, service areas, and bio |
| `GET` | `/volunteers/me/reports` | Volunteer | List reports assigned to the current volunteer |
| `PATCH` | `/volunteers/reports/:id/status` | Assigned volunteer or admin | Advance an allowed status; volunteers can start/resolve their assignment |

## Admin endpoints

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| `GET` | `/admin/summary` | Admin | Counts by report status/urgency and user role |
| `GET` | `/admin/users` | Admin | Paginated user search/filter |
| `PATCH` | `/admin/users/:id/status` | Admin | Change active state and optionally role |
| `GET` | `/admin/audit` | Admin | Paginated audit events, optionally filtered by action |
| `GET` | `/admin/volunteers/available` | Admin | List verified, active, available volunteers |
| `POST` | `/admin/reports/:id/assignment` | Admin | Assign an available volunteer with `{ "volunteerId": "..." }` |
| `DELETE` | `/admin/reports/:id/assignment` | Admin | Remove an assignment from an assigned report |

Administrators cannot deactivate or demote themselves through the API. A volunteer with open `assigned` or `in_progress` work must have those reports resolved or reassigned before their role or active status changes.

## Health

`GET /health` and `GET /v1/health` are available below `/api` for service checks.
