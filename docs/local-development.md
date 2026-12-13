# Local development

## Prerequisites

- Node.js 20.19+ or 22.12+ and npm.
- MongoDB running locally, or a MongoDB Atlas database URI.
- SMTP credentials for real account-verification and password-reset email delivery.

## Start the application

1. From the repository root, install packages:

   ```powershell
   npm install
   ```

2. Create the local environment file and edit it:

   ```powershell
   Copy-Item .env.example .env
   ```

   Set `MONGODB_URI` and replace both JWT secret placeholders with different random secrets. The server intentionally rejects the sample JWT placeholders when authentication is used.

3. Start MongoDB using your local installation or Atlas.
4. Open a terminal for the API:

   ```powershell
   npm run server
   ```

   Wait for `Connected to MongoDB` and `server_listening`.

5. Open a second terminal for the React client:

   ```powershell
   npm run dev
   ```

6. Open the Vite URL shown in the terminal (normally `http://localhost:5173`). Vite proxies `/api` calls to `http://localhost:5000`.

`npm run dev:server` starts the API with automatic restarts. Stop either process with `Ctrl+C`.

## Accounts and test data

There are no committed seed accounts or seed scripts. Create a user through the registration page and verify their email. To bootstrap a first administrator in a local development database, use MongoDB Compass to edit only your own verified user document in the `users` collection and set `role` to `admin`; never do this against an unapproved production account. Admins can then assign `volunteer` role to verified volunteers. New user registrations cannot select their own role.

Automated tests use temporary fixtures and do not create reusable login accounts. The backend test suite does not require the application database; starting the API does.

## Common problems

| Symptom | Check |
| --- | --- |
| API says `MONGODB_URI is required` | Copy `.env.example` to `.env`, set the URI, and restart the API |
| Mongo connection refused | Start MongoDB or check Atlas connectivity, credentials, and network allowlist |
| Registration returns `EMAIL_NOT_CONFIGURED` | Configure all SMTP settings; email is required before account creation |
| Login says email is unverified | Follow the verification link; verify SMTP delivery and `CLIENT_URL` |
| Browser reports a CORS error | Confirm the frontend origin is exactly listed in `CLIENT_URL` |
| Cookie-authenticated request returns `CSRF_REQUIRED` | Load/reload the app to initialize CSRF state; do not strip cookies or the `X-CSRF-Token` header |
| User cannot open volunteer/admin page | Confirm an administrator has granted the role; page guards and API roles are separate checks |
| Local report image is missing | Local uploads live in ignored `uploads/`; development data/files are not production storage |
| Port 5000 or 5173 is occupied | Stop the other process or change the corresponding local server configuration |
