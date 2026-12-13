# Security and environment configuration

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `NODE_ENV` | No (`development` default) | Controls secure cookies and production-only HTTPS/CSP behavior |
| `PORT` | No (`5000` default) | API listen port |
| `MONGODB_URI` | Yes for API startup | MongoDB connection string |
| `CLIENT_URL` | Production required | Exact frontend origin allowlist; comma-separated origins are supported, without paths or wildcards |
| `VITE_API_BASE_URL` | No (`/api/v1` fallback) | API base compiled into the browser bundle |
| `JWT_ACCESS_SECRET` | Yes for authentication | Random secret, at least 32 characters |
| `JWT_REFRESH_SECRET` | Yes for authentication | Different random secret, at least 32 characters |
| `JWT_ACCESS_EXPIRES` | No (`15m` default) | Access-token expiry (for example `15m`) |
| `JWT_REFRESH_EXPIRES` | No (`7d` default) | Refresh-token expiry and refresh/CSRF cookie lifetime (for example `7d` or `12h`) |
| `SMTP_HOST` | Required for email | SMTP server hostname |
| `SMTP_PORT` | Required for email | SMTP port; port 465 uses TLS |
| `SMTP_USER` | Required for email | SMTP account |
| `SMTP_PASSWORD` | Required for email | SMTP credential |
| `EMAIL_FROM` | No (`SMTP_USER` fallback) | Message sender address |
| `CLOUDINARY_CLOUD_NAME` | Required in production | Cloudinary cloud identifier |
| `CLOUDINARY_API_KEY` | Required in production | Cloudinary API key |
| `CLOUDINARY_API_SECRET` | Required in production | Cloudinary API secret |

The complete placeholder file is `.env.example`. The server rejects the example JWT values and refuses to use the same value for both token secrets.

## Implemented controls

- Helmet security headers and a restrictive Content Security Policy. HTTPS upgrading is enabled in production only; map tiles and required image/font sources are explicitly allowed.
- CORS allows exact configured origins and credentials. Production requires HTTPS origins. Requests without an `Origin` header are permitted for server-to-server clients; API authentication/authorization still applies.
- Global API, authentication, and image-upload rate limits return structured JSON errors.
- Cookie authentication uses HTTP-only, SameSite cookies, secure cookies in production, CSRF validation, short-lived access tokens, rotating refresh tokens, and hashed/revocable refresh records.
- Zod request schemas reject unknown fields and malformed values. Multer enforces request-size/count limits; image signatures are verified and images are re-encoded.
- Role, report ownership, volunteer assignment, and status transitions are checked server-side.
- Audit events record selected administrative changes. Request/error logs omit request bodies, query strings, cookies, authorization headers, secrets, and error messages.
- Dependabot is configured for npm packages and GitHub Actions. Review Dependabot alerts and run `npm audit` before deployment.

## Operational cautions

- Use HTTPS for deployed clients and APIs. Do not put JWT secrets, SMTP credentials, Cloudinary secrets, or MongoDB credentials in frontend `VITE_` variables.
- Public report serialization intentionally reduces location precision. Treat exact locations and contact details as sensitive operational information.
- Keep backups access-controlled, test restoration in isolation, and retain a rollback build; see [deployment](deployment.md).
- The built-in rate-limit store is process-local. Multi-instance deployments should configure a shared rate-limit store and trusted proxy settings appropriate to the hosting topology.
- `style-src 'unsafe-inline'` is needed by current map styling; avoid adding inline scripts or broad script sources to the CSP.
