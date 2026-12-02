# Codebase Audit: MERN App → ClientFlow Lite

**Date:** 2 December 2026 · **Scope:** the whole repository (31 tracked files, about 710 lines of source) · **Mode:** read-only. No application code was changed.

## 1. Summary

The project is a small, clean MERN starter. It has a working signup/login flow with hashed passwords, a protected home page, and a single-project Vercel deployment that's live. That foundation is worth keeping. Nothing needs to be thrown away.

It is not yet ready to become a multi-user product. The probes found **4 security and robustness problems that must be fixed first**:

1. The notes API is open to anyone.
2. Malformed input crashes requests with a 500 error.
3. There's no rate limiting on login.
4. Local development and tests write to the **production** database.

ClientFlow Lite is mostly **new functionality**: prospects, a website scanner, rules, reports and analytics. The plan therefore extends the current architecture rather than replacing it.

Two architectural decisions need your input before Phase 2 (section 8): where Lighthouse and Playwright run, and what "profit or loss" means.

## 2. Current architecture

```
Browser ──► Vercel (one project, one domain)
             ├── client/dist   static React build (Vite)       ← all non-/api paths → index.html
             └── api/index.js  one serverless function         ← /api/* rewritten here
                     └── server/src/app.js (Express 5)
                           ├── /api/health        public
                           ├── /api/auth/*        signup, login, logout, me
                           └── /api/notes         ⚠ public, no auth
                                  └── Mongoose 9 ──► MongoDB Atlas (free M0, cluster0)
```

| Layer | Technology | Notes |
|---|---|---|
| Frontend | React 19, Vite 8, React Router 7, Tailwind CSS 4 | Design tokens are in `client/src/index.css` (`cream`, `ink`, `accent`, `font-display`, `animate-marquee`) |
| Backend | Express 5, Mongoose 9, bcryptjs, jsonwebtoken | ESM. Routes call models directly; there's no controller or service layer yet |
| Auth | JWT (7 days) in an httpOnly, SameSite=Lax cookie (Secure in production) | No roles, no workspaces |
| Database | MongoDB Atlas M0, database name **`test`** | Collections: `users` (4 docs, unique `email` index), `notes` (1 doc) |
| Hosting | Vercel Hobby, GitHub auto-deploy from `main` | `vercel.json`: install both apps, build the client, rewrite `/api/*` |
| Tests | 1 backend integration test (`server/tests/auth.test.mjs`) | No frontend tests, no CI |

**Environment variables (names only):**
- `server/.env` has `MONGODB_URI` and `JWT_SECRET`.
- `.env.local` has `VERCEL_OIDC_TOKEN`, which the Vercel CLI created.
- On Vercel, `MONGODB_URI` and `JWT_SECRET` are set for **Production only**. Preview and Development have none.

## 3. Checks that were run

| Check | Result |
|---|---|
| `npm run build` (client) | ✅ Passes |
| `npx oxlint` (client) | ⚠ 1 warning: `Home.jsx:205` calls `new Date()` during render (copyright year) |
| `npm test` (server auth test, real DB) | ✅ Passes |
| `npm audit` (client and server) | ✅ 0 known vulnerabilities |
| Edge-case probes against a local server | ❌ 7 failures. See section 4 |

## 4. Findings, ranked

### 🔴 Critical: fix before building anything new

| # | Finding | Evidence | Fix |
|---|---|---|---|
| C1 | **Notes API is fully public.** Anyone on the internet can read every note and create new ones. Notes have no owner. | `POST /api/notes` without login returned **201**; `GET` returned **200** with all notes | Remove the demo notes feature (not needed for ClientFlow), or protect it with `requireAuth` plus an owner field |
| C2 | **Local dev and tests use the production database.** `npm test` creates and deletes users in the same database the live site uses. A bug in a test could wipe real data. | `server/.env` and Vercel Production use the same cluster and database (`test`) | Use a separate database name for development and tests (for example `clientflow_dev`), and set production to `clientflow` |
| C3 | **No rate limiting on login or signup.** Passwords can be guessed without limit. | 13 wrong logins in a row were all processed (401 each time, never blocked) | Add a rate limit. Because Vercel runs several instances, an in-memory counter is weak, so store counters in MongoDB with a TTL index (no Redis needed) |

### 🟠 High

| # | Finding | Evidence | Fix |
|---|---|---|---|
| H1 | **Bad input causes 500 errors instead of 400.** A name over 60 characters, an email sent as an object, or a password sent as a number all crash with "Server error". | All 4 probes returned **500** | Validate types at the API boundary, and map Mongoose `ValidationError` to 400 and duplicate-key errors (`E11000`) to 409 in the error handler |
| H2 | **Login with `email: {"$gt": ""}` reaches the code** (NoSQL-injection shape). It currently fails safely with a 500 because `.toLowerCase()` throws, but only by accident. | Probe returned 500 | Same as H1: require strings. Optionally add `mongoose.set('sanitizeFilter', true)` |
| H3 | **No security headers.** The `X-Powered-By: Express` header reveals the server stack. | No `X-Content-Type-Options`, `Strict-Transport-Security` or `Content-Security-Policy` | Run `app.disable('x-powered-by')` and set the basic headers, either with `helmet` (1 dependency) or in `vercel.json` |
| H4 | **Preview deployments have no database or JWT secret.** Any branch or PR preview will fail on every API call. | `vercel env ls` shows Production only | Add both variables for Preview, pointing at the dev database |
| H5 | **No roles and no workspaces.** Admin vs client and per-workspace data isolation are core requirements. | `User` has only name, email and password | Add `role` (`admin`/`member`) and `workspace` to `User`, and filter every query by workspace |

### 🟡 Medium

| # | Finding | Fix |
|---|---|---|
| M1 | Routes contain all the business logic (no service layer). That's fine today, but the audit engine will be large. | Introduce `services/` for analysis, rules and scoring, and keep routes thin |
| M2 | API responses are inconsistent (`{message}`, a bare object, a bare array) | Use one shape: `{ data }` on success and `{ error: { message, code } }` on failure |
| M3 | Lists have no pagination (`GET /api/notes` returns everything) | Paginate prospect and audit lists (`?page=&limit=`, capped) |
| M4 | `client/src/api.js` always sends JSON, so it can't upload a CSV file | Let it pass `FormData` through without a JSON header |
| M5 | A JWT can't be revoked before it expires (7 days); changing the password doesn't log out other devices | Acceptable for the MVP. Later, add `tokenVersion` on the user |
| M6 | The only test hits the real database and isn't run automatically | Point tests at the dev database, add unit tests for the rules engine, and later run them in CI |
| M7 | Production data sits in a database literally named `test` (the connection string has no database name) | Fixed by C2 |

### 🟢 Low

- **L1:** a lint warning for the `new Date()` call in render in `Home.jsx`.
- **L2:** the `Home.jsx` roadmap and FAQ are hard-coded marketing content. The dashboard will replace them.
- **L3:** `res.clearCookie` doesn't repeat the cookie options. It works in current browsers, but passing the same `path` is safer.
- **L4:** CSRF relies on SameSite=Lax cookies. That's acceptable for JSON APIs; revisit if forms ever post cross-site.
- **L5:** `README.md` doesn't mention `JWT_SECRET` or the test command.

### What works well
- Passwords are stored only as bcrypt hashes (cost 10), and `select: false` keeps them out of queries.
- The login cookie is httpOnly and Secure, and login gives the same error for a wrong email or a wrong password, so it doesn't reveal which emails have accounts.
- The MongoDB connection is cached for serverless use, and the API works through one Vercel function on the same domain, so there are no CORS problems.
- The design is consistent and works on phones, and `AuthForm` is a reusable form layout.

## 5. What can be reused

| Existing piece | Reused for |
|---|---|
| `server/src/config/db.js` (`connectDB`) | As is |
| `server/src/middleware/auth.js` (`requireAuth`) | As is, plus a new `requireRole('admin')` next to it |
| `server/src/models/User.js` | Extended with `role` and `workspace` |
| `server/src/routes/auth.js` | Signup also creates the user's workspace (the first user becomes admin) |
| `server/src/app.js` error handler | Extended to map validation and duplicate-key errors |
| `server/tests/auth.test.mjs` | Same pattern for the prospect and audit API tests |
| `client/src/api.js` | Extended for `FormData` (CSV import) |
| `client/src/components/AuthForm.jsx`, `Login.jsx`, `Signup.jsx` | As is, plus a "Workspace name" field on signup |
| `client/src/App.jsx` routing and auth check | Adds new routes and role-based guards |
| `client/src/index.css` design tokens and the `Home.jsx` visual style | The whole ClientFlow UI uses this style |
| `vercel.json`, `api/index.js` | As is, unless the scanning decision (section 8) adds a worker |

**To be removed:** `models/Note.js` and `routes/notes.js`, the demo feature behind finding C1, if you agree.

## 6. Proposed target architecture

```
server/src/
  models/      User (+role, workspace) · Workspace · Prospect · Audit · RateLimit
  routes/      auth · prospects · audits · reports · dashboard · admin   (thin: validate → call service → respond)
  services/
    safeFetch.js          SSRF-safe HTTP client (the only way the server touches outside URLs)
    analyzers/html.js     title, meta, headings, alt text, forms, CTAs, links
    analyzers/lighthouse.js   (depends on decision A)
    analyzers/mobile.js       (depends on decision A)
    rules.js              deterministic opportunity rules → { title, evidence, service, priority, confidence, action }
    scoring.js            0–100 score with a per-rule breakdown (explainable)
    recommendations.js    text templates filled only from real audit findings
    csvImport.js          validated CSV → prospects
  middleware/  auth (+requireRole) · validate · rateLimit
client/src/
  pages/       Dashboard · Prospects · ProspectDetail · AuditReport · Admin (analytics, profit/loss)
  components/  AuthForm · StatCard · Chart · StatusBadge · ScoreBreakdown · OpportunityCard · DataTable
```

**Data model:**
- **Prospect:** `workspace`, `name`, `url`, `domain` (normalised), `country`, `industry`, `status` (New / Analysing / Qualified / Contacted / Converted / Rejected), `buyingIntent` (`unverified` by default, set by a person), `latestAudit`.
- **Duplicates:** a unique index on `{workspace, domain}` prevents duplicate prospects.
- **Audit:** `prospect`, `workspace`, `checks` (raw evidence), `opportunities[]`, `score`, `scoreBreakdown[]`, `status`, `error` and timestamps.

**SSRF protection, in `safeFetch.js`:**
- Allow only `http`/`https` on ports 80 and 443.
- Resolve DNS first, then reject loopback, private, link-local, CGNAT, multicast and reserved ranges, for both IPv4 and IPv6 (including IPv4-mapped IPv6).
- **Connect to the already-checked IP** so DNS rebinding can't swap the address.
- Follow redirects manually, at most 3 hops, and re-check every hop.
- Time out after 10 seconds, stop reading after 2 MB, and accept only `text/html`.
- Unit tests cover each blocked case.

## 7. Prioritised implementation plan

Each phase is small, testable and deployable on its own.

| Phase | Delivers | Verified by |
|---|---|---|
| **0. Hardening** | Fixes C1–C3, H1–H4, M2. Separate dev and production databases | Probe script: 400 instead of 500, login blocked after N attempts, notes gone |
| **1. Workspaces and roles** | Workspace created on signup, `admin`/`member` roles, admin-only routes | Tests: a member gets 403 on admin routes; workspace A can't see workspace B's data |
| **2. Prospects** | Create, read, update and delete prospects with validation; statuses; duplicate prevention; search, filter, sort and pagination; Prospects page | API tests plus a check in the browser |
| **3. Safe fetch and HTML analysis** | URL validation, SSRF guard, HTML checks, broken internal links (first 20), contact and conversion detection, saved audits with evidence | SSRF unit tests (localhost, 10.x, 169.254.x, `[::1]`, redirect to private IP); a real audit of a public site |
| **4. Opportunity engine** | Rules, 0–100 score with a breakdown, "technical opportunity" kept separate from "buying intent (unverified)", recommendation templates | Unit tests with fixed HTML inputs, so the output is deterministic |
| **5. Lighthouse and mobile** | Performance, accessibility, SEO and best-practice scores; mobile layout check | Depends on decision A |
| **6. Dashboard and admin analytics** | Totals, recent audits, opportunity and status distribution; admin charts; profit/loss | Depends on decision B. Numbers checked against the database |
| **7. Reports** | Client-friendly report page and a downloadable PDF | The PDF opens and shows only real findings |
| **8. CSV import** | Upload with checks on size (≤ 1 MB), rows (≤ 500), columns and URLs; per-row error report | Tests with good, bad and duplicate rows |

**Dependencies to add:** none until they're needed, and each one gets checked first. Likely candidates:
- an HTML parser (`node-html-parser`) for Phase 3
- `recharts` for the Phase 6 charts
- a CSV parser (`papaparse`) for Phase 8

## 8. Decisions needed from you

**A. Where to run Lighthouse and Playwright.** These need a real Chrome browser, which is heavy on Vercel's Hobby plan (large bundle, slow cold starts, limits on CPU time). Options:

1. **Google PageSpeed Insights API (recommended for the MVP).** It runs real Lighthouse on Google's servers, works without an API key (low daily quota; an optional free key raises it), adds no Chrome to our bundle, and Google fetches the site, which also removes SSRF risk for this part. Playwright mobile testing would be replaced by Lighthouse's mobile emulation (viewport, tap targets, font sizes).
2. **Chrome inside a Vercel function** (`@sparticuz/chromium` with `playwright-core` and Lighthouse). Self-contained, but it's at the edge of Hobby-plan limits and fragile.
3. **A separate worker** on Railway, Render or a VPS that runs Chrome and saves results to MongoDB. The most capable option, but it's one more service to host and maintain.

**B. "Admin side" and "profit or loss".** ClientFlow has no money data yet. To show profit or loss honestly, the app needs real numbers to come from somewhere. The suggested model:
- **Data:** when a prospect is marked **Converted**, you enter the **deal value** (₹) and the **cost** (hours × rate, or a fixed amount). Profit = value − cost. The admin dashboard charts revenue, cost, profit/loss per month, conversion rate and win/loss by industry and country.
- **Admin:** the workspace owner. They see all team members' prospects and the financial analytics.
- **Client / member:** a team member who works on their own prospects and sees operational stats only, with no financial data.

Please confirm or correct this, especially whether "client side" means **your team members** or **your customers** (the businesses you audit) logging in to see their own reports.

---

## 9. Fix status (Phase 0, 2 December 2026)

| # | Status | What was done |
|---|---|---|
| C1 | ✅ Fixed | Removed the public notes feature (`Note` model and `/api/notes`). Unknown `/api/*` routes return a JSON 404 |
| C2 | ✅ Fixed | New required `MONGODB_DB` variable. Production uses `clientflow`, local and preview use `clientflow_dev`. Tests refuse any database not ending in `_dev`/`_test`. The 4 production users were copied from `test` to `clientflow` with the same IDs and hashes; the `test` database is kept as a backup |
| C3 | ✅ Fixed | MongoDB-backed rate limits (TTL index): login 10 per 15 minutes per IP, signup 5 per hour per IP, returning 429 with `Retry-After` |
| H1 | ✅ Fixed | Type checks on all auth inputs. The error handler maps validation errors and malformed JSON to 400, duplicates to 409 and oversized bodies to 413 |
| H2 | ✅ Fixed | Non-string input is rejected, and `mongoose.set('sanitizeFilter', true)` is on globally |
| H3 | ✅ Fixed | `X-Powered-By` removed. CSP, HSTS, nosniff, X-Frame-Options, Referrer-Policy and Permissions-Policy set in `vercel.json` |
| H4 | ✅ Fixed | `MONGODB_URI`, `MONGODB_DB` (`clientflow_dev`) and a separate `JWT_SECRET` added for Preview |
| H5 | ⏳ Next task | Roles and workspaces wait on decision B (what "client side" means) |
| M1 | ⏳ Phase 3 | The service layer will be added along with the first real business logic (the analysis engine) |
| M2 | ✅ Fixed | Every response is `{ data }` or `{ error: { message, code } }` |
| M3 | ✅ N/A | The only unpaginated list (notes) was removed. Prospect lists will be paginated from the start |
| M4 | ✅ Fixed | `api.js` passes `FormData` through for file uploads |
| M5 | ⏳ Later | Token revocation only matters once password change exists |
| M6 | ✅ Fixed | 19-check test suite on the dev database (validation, injection shape, rate limits, response shape, removed routes). CI is not set up yet |
| M7 | ✅ Fixed | Covered by C2 |
| L1 | ✅ Fixed | The year is computed once at module level, and lint is clean |
| L2 | ⏳ Phase 6 | Home content will be replaced by the dashboard |
| L3 | ✅ Fixed | `clearCookie` uses the same options as `cookie` |
| L4 | ✅ OK | SameSite=Lax is kept, with no cross-site forms |
| L5 | ✅ Fixed | README documents the variables, tests, API conventions and deployment |
| — | ✅ Extra | `connectDB` now caches the connection promise, so concurrent cold-start requests share one connection and a failed connect can be retried |
