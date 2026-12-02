# MERN App → ClientFlow Lite (React + Tailwind + Express + MongoDB)

## Run locally
1. `npm run install:all`
2. Copy `server/.env.example` to `server/.env` and fill in:
   - `MONGODB_URI`: your MongoDB Atlas connection string
   - `MONGODB_DB`: `clientflow_dev` (local development never touches the production database)
   - `JWT_SECRET`: any long random string
3. `npm run dev` (starts the API on http://localhost:5001 and the site on http://localhost:5173)

## Tests
`cd server && npm test`. The tests refuse to run unless `MONGODB_DB` ends in `_dev` or `_test`.

## API conventions
- Success: `{ "data": ... }`
- Failure: `{ "error": { "message": "...", "code": "VALIDATION_ERROR" } }`
- Login is limited to 10 attempts per 15 minutes per IP, and signup to 5 per hour. Counters are stored in MongoDB.

## Deploy (Vercel)
Every push to `main` deploys automatically. Environment variables on Vercel:

| Variable | Production | Preview |
|---|---|---|
| `MONGODB_URI` | ✓ | ✓ |
| `MONGODB_DB` | `clientflow` | `clientflow_dev` |
| `JWT_SECRET` | ✓ | ✓ (different value) |
| `RESEND_API_KEY` | ✓ (optional: turns on enquiry emails) | |
| `NOTIFY_EMAIL` | ✓ (who gets enquiry emails; comma-separated) | |

Enquiry emails are sent with Resend. Without a verified domain, Resend only delivers to the address of the Resend account itself. To email other addresses, verify a domain in Resend and set `NOTIFY_FROM`, for example `Kep's <hello@yourdomain.com>`.

Security headers (CSP, HSTS, nosniff and others) are set in `vercel.json`.
