# Testing

Install dependencies once with `npm install`. The test suites use synthetic local fixtures and do not require SMTP, Cloudinary, or a running MongoDB instance.

## Commands

```sh
npm test
npm run test:frontend
npm run lint
npm run build
```

- `npm test` runs Node's built-in backend tests under `server/tests/`.
- `npm run test:frontend` runs Vitest in jsdom with React Testing Library.
- `npm run lint` checks the repository with ESLint.
- `npm run build` generates the production React client in `dist/`.

## Coverage currently included

Backend tests cover token handling, authentication middleware and CSRF, API health/error responses, model validation, Zod schemas, public/private report serialization, workflow transitions, upload signature detection and image normalization, exact-origin CORS, CSP production/development behavior, and rate-limit response shape.

Frontend tests cover session restoration/retry/login/logout behavior, protected and role-based routes, forgot/reset password forms, CSRF headers, and eligible one-time API refresh retries.

There is no Playwright end-to-end suite or automated browser test yet. Do not treat unit/component tests as proof that a configured production SMTP, Cloudinary, reverse proxy, or MongoDB deployment works; validate those integrations in a safe staging environment. Build currently emits a non-fatal Vite warning because the main JavaScript chunk is slightly above the 500 kB advisory threshold.
