# Deployment and recovery

This repository builds the React client and runs the API as separate processes. Choose a hosting setup that can serve the static `dist/` output and run the Node API, or deploy the client and API separately.

## Production checklist

1. Build with production `VITE_API_BASE_URL` configured. For a same-origin reverse proxy use `/api/v1`; for a separate API origin use its HTTPS URL and allow the exact client origin in `CLIENT_URL`.
2. Set `NODE_ENV=production`, `PORT`, and a reachable `MONGODB_URI`.
3. Configure exact HTTPS client origins in `CLIENT_URL` (comma-separated if needed). The first origin is used in verification and reset links.
4. Supply separate, random JWT access/refresh secrets, each at least 32 characters. Do not use the example placeholders.
5. Configure SMTP so verification and reset messages can be sent.
6. Configure Cloudinary credentials. Local filesystem image storage is deliberately unavailable in production.
7. Terminate TLS at the hosting edge and preserve secure cookie behavior. Set up monitoring for health endpoints and structured logs.
8. Enable Dependabot and review dependency alerts/updates. Run `npm audit` and review findings before release.
9. Run `npm run lint`, `npm test`, `npm run test:frontend`, and `npm run build`.

The latest dependency installation reported 14 audit findings (5 moderate, 8 high, 1 critical). This workspace has not run a fresh `npm audit` or resolved those advisories; review the current audit output and upgrade path before production.

Environment variables are listed in `.env.example` and described in [security](security.md). Never commit `.env` or paste secret values into issue trackers or logs.

## Reverse proxies

The Express application currently does not set `trust proxy`. If deployed behind a proxy/load balancer, configure the Express trusted proxy hops to match the hosting topology before relying on IP-based rate limits or secure protocol detection. Do not blindly trust all forwarded headers from the public internet.

## Backup, restore, and rollback

Take a compressed MongoDB archive before a release or operational data change, and store it outside the repository with restricted access:

```sh
mongodump --uri="<MONGODB_URI>" --archive=streetpaws-backup.archive --gzip
```

Verify restore procedures in an isolated database, mapping the production namespace to a separate namespace:

```sh
mongorestore --uri="<RESTORE_MONGODB_URI>" --archive=streetpaws-backup.archive --gzip --nsFrom="streetpaws.*" --nsTo="streetpaws-restore.*"
```

Restore examples are templates; replace values using your hosting provider's secret manager. Do not use destructive restore flags against production without an approved incident/recovery plan.

Application rollback means redeploying the prior known-good client/API versions and restoring the matching environment configuration. If data or indexes changed incompatibly, first restore to an isolated database and follow the provider's recovery procedure. Preserve the current database until the restore has been verified.

Cloudinary objects are stored outside MongoDB; include their retention and recovery in the organization's storage plan.
