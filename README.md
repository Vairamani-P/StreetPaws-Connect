# StreetPaws Connect

StreetPaws Connect is an animal rescue management platform built with React and Vite on the frontend and Node.js, Express, and MongoDB on the backend.

## Requirements

- Node.js 20.19+ or 22.12+
- npm
- MongoDB running locally, or a MongoDB Atlas connection string

## Local setup

1. Install dependencies with `npm install`.
2. Copy `.env.example` to `.env`.
3. Set `MONGODB_URI` to your local MongoDB URL or Atlas connection string.
4. Set `VITE_API_BASE_URL=/api/v1` for the frontend (the local Vite proxy is configured by default).
5. Replace both example JWT secrets with different random values of at least 32 characters.
6. Configure `RESEND_API_KEY` and `EMAIL_FROM` with your Resend credentials and verified sender address to enable registration verification and password reset emails.
7. Start the API with `npm run server`.
8. In a separate terminal, start the frontend with `npm run dev`.

The Vite development server proxies `/api` requests to `http://localhost:5000`. The API listens on port `5000` by default and exposes `/api/health` and `/api/v1/health`.

## Available scripts

- `npm run dev` — start the React/Vite development server.
- `npm run dev:server` — start the API with automatic restarts.
- `npm run server` — start the API.
- `npm run build` — create a production frontend build.
- `npm run lint` — run ESLint.
- `npm test` — run backend Node.js tests.
- `npm run test:frontend` — run React component and API-client tests.

## Documentation

- [Architecture and project structure](docs/architecture.md)
- [Local development and troubleshooting](docs/local-development.md)
- [API endpoints and authorization](docs/api.md)
- [MongoDB data models](docs/data-models.md)
- [Security and environment variables](docs/security.md)
- [Deployment, backup, and rollback](docs/deployment.md)
- [Automated testing](docs/testing.md)

## Backend layout

- `server/app.js` — Express middleware and route setup.
- `server/index.js` — database connection and server lifecycle.
- `server/config/` — database configuration.
- `server/routes/` — API routes.
- `server/middleware/` — request and error middleware.
- `server/utils/` — shared API utilities.

Never commit `.env` files or real credentials. `.env.example` contains placeholders only.

## Production security and operations

- Set `NODE_ENV=production`, use separate randomly generated JWT access and refresh secrets (at least 32 characters), and configure `CLIENT_URL` with exact HTTPS origins only. Multiple origins may be comma-separated. Wildcards and URL paths are rejected.
- Use HTTPS at the edge so secure, HTTP-only, SameSite cookies remain protected. The API applies Helmet security headers and a content security policy that permits only the app, configured map tiles, Google Fonts, and Cloudinary images.
- API requests have a global rate limit; authentication and image uploads have tighter limits. Rate-limit responses use the standard JSON error format.
- Request logs contain method, path, status, duration, and a request ID. Request bodies, query strings, cookies, authorization headers, and secret values are not logged. Server failures log only safe error metadata.
- Enable GitHub Dependabot alerts and review the weekly dependency update PRs. Run `npm audit` before deployment and resolve or explicitly assess reported vulnerabilities before releasing.
- Back up MongoDB before deployments or operational changes. For example, create a compressed archive with `mongodump --uri="<MONGODB_URI>" --archive=streetpaws-backup.archive --gzip`; store it outside the repository with restricted access. Test restores in an isolated database using `mongorestore --uri="<RESTORE_MONGODB_URI>" --archive=streetpaws-backup.archive --gzip --nsFrom="streetpaws.*" --nsTo="streetpaws-restore.*"`.
- Roll back by redeploying the prior application build. If a release changes database data or indexes incompatibly, restore the verified backup to an isolated database first and follow the deployment provider's recovery procedure; never use destructive restore flags against production without an approved recovery plan.

## Authentication API

Authentication endpoints are under `/api/v1/auth`: register, login, logout, refresh, current user, email verification, and password reset. Account creation requires configured SMTP email delivery, and users must verify their email before signing in. The browser uses HTTP-only access and refresh cookies plus a CSRF token for unsafe cookie-authenticated requests.

## Report images

Report owners and administrators can upload up to five JPEG, PNG, or WebP images per report (5 MB each). Images are checked by file signature, stripped of metadata by re-encoding to WebP, and resized. Configure Cloudinary credentials for production; development without Cloudinary stores files in the git-ignored `uploads/` directory.

## Code0 AI Development Experience

Code0 was used as an AI-assisted development tool to plan and implement the StreetPaws Connect MERN application.

### Key Code0 Development Activities

1. **Project Architecture and Foundation**
   - Code0 helped plan the MERN architecture and project structure.
   - I reviewed the generated structure and verified that the frontend and backend could run locally.

2. **Backend and Database**
   - Code0 assisted with MongoDB models, Express APIs, validation, and error handling.
   - I checked the API implementation and ran backend tests.

3. **Authentication and Role-Based Workflows**
   - Code0 assisted with authentication, protected routes, and admin and volunteer workflows.
   - I verified email delivery and reviewed the authentication flow; complete sign-in verification is still pending configuration.

4. **Frontend and Reporting**
   - Code0 assisted with React pages, incident reporting, report status tracking, and dashboards.
   - I manually tested report submission and confirmed that submitted reports persisted after refreshing the page.

5. **Testing, Security, and Documentation**
   - Code0 assisted with automated tests, security improvements, and project documentation.
   - I independently ran the test suite (36 tests passed), ESLint, and the production build.

### Independent Verification

I reviewed the implementation, ran the application locally, checked report persistence, and executed the available automated tests and production build. I used these checks to verify the generated implementation rather than relying only on AI output.

## Additional Development Activities and Code0 Review

### Code0 VS Code Extension Usage

As part of the practical assessment, I installed and used the official Code0 VS Code extension (`frigga.code0`, version 2.3.2) with the StreetPaws Connect repository.

I used Code0 Chat to review the existing MERN project and identify functional, security, testing, and code-quality gaps. I asked it to analyze the implementation, identify potential issues with relevant file paths, distinguish verified findings from recommendations, and avoid modifying files during the initial audit.

### Findings Reviewed and Improvements Made

**1. User Identity Comparison**

- Code0 identified potential mismatches between MongoDB `_id` and frontend `id` comparisons.
- I inspected the Mongoose serialization logic and verified that the API exposes `_id`.
- I corrected the admin self-identity comparison in `src/components/admin/AdminUsers.jsx`.
- I corrected the report ownership comparison in `src/pages/ReportDetail.jsx`.

**2. Production Dependency Security**

- The audit identified security advisories affecting Sharp and Zod.
- I updated Zod through `npm audit fix` and upgraded Sharp to `0.35.6`.
- I ran `npm audit --omit=dev` and verified that it reported zero production vulnerabilities.

**3. Image Processing Test Debugging**

- After upgrading Sharp, an existing PNG processing test failed because its original image fixture could not be decoded.
- I investigated the failure and replaced the fixture with a valid PNG generated using Sharp.
- I reran the automated tests and confirmed that all tests passed.

### Additional Project Verification

The following checks were independently performed after the improvements:

| Verification | Result |
|---|---|
| Backend automated tests | 36 passed |
| ESLint | Passed |
| Vite production build | Successful |
| Production dependency audit | 0 vulnerabilities |
| Git working tree (before this README update) | Clean |
| GitHub push of application changes | Successful |

### GitHub Version Control

The reviewed application improvements were committed and pushed to the public GitHub repository.

- Identity comparison fixes: `067e350`
- Dependency security and image test updates: `af8380f`

### Independent Understanding

I reviewed the relevant source files, examined Code0's findings, made selected corrections, investigated test failures, and executed the verification commands independently. I treated AI-generated findings as suggestions to inspect and validate rather than accepting them without review.

## Application Screenshots

### Homepage

![StreetPaws Connect Homepage](docs/screenshots/homepage.png)

### Volunteer Dashboard

![StreetPaws Connect Volunteer Dashboard](docs/screenshots/volunteer-dashboard.png)

### Report a Dog

![StreetPaws Connect Report a Dog Page](docs/screenshots/report-dog.png)
