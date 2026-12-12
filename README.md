# FoundIt – Smart Lost & Found Platform

A MERN application that connects people who have lost belongings with people who have found them, in colleges, offices and public spaces.

## Problem statement
Lost-and-found in shared spaces usually means a noticeboard or a WhatsApp group: nothing is searchable, nobody can prove ownership, and reports disappear. FoundIt gives every report a searchable listing and a claim workflow, so a finder can review ownership claims and hand the item to the right person.

## Features
1. **Authentication** – register, login, logout, bcrypt-hashed passwords, JWT, protected routes.
2. **Lost reports** – title, description, category, location, date lost, optional photo.
3. **Found reports** – same fields with date found.
4. **Browse & search** – item cards, debounced text search, Lost/Found filter, category filter, pagination, detail pages.
5. **Claim management** – claim a found item with a message; the finder accepts or rejects. Duplicate claims, claiming your own item and acting on someone else's claim are blocked. Accepting a claim marks the item `claimed`, rejects other pending claims and reveals contact details to the claimant.
6. **Dashboard** – total / lost / found counts, pending claims, recent activity, view / edit / delete your reports.
- Light ("Hybrid Modern Minimal": charcoal sidebar, light content, violet accent) and full dark theme with a toggle, saved in `localStorage`.

## Tech stack
React 18, Vite 8, Tailwind CSS 3, React Router 7, Axios, Lucide React · Node.js, Express 4 · MongoDB, Mongoose 9 · JWT (`jsonwebtoken`), `bcryptjs` · Jest, Supertest, mongodb-memory-server.

## Architecture
```
FoundIt/
├── frontend/               React + Vite
│   └── src/
│       ├── components/     Reusable UI (ItemCard, ItemForm, Badges, Spinner, EmptyState, ...)
│       ├── context/        AuthContext, ThemeContext, ToastContext
│       ├── hooks/          useDebounce
│       ├── layouts/        AppLayout (sidebar + header)
│       ├── pages/          Browse, ItemDetail, ReportItem, EditItem, Claims, Dashboard, AuthPage
│       ├── services/       api.js (Axios instance, JWT interceptor, error helper)
│       └── utils/          formatting, image compression
├── backend/
│   ├── config/             db.js
│   ├── controllers/        auth, item, claim logic
│   ├── middleware/         auth.js (JWT), errorHandler.js
│   ├── models/             User, Item, Claim
│   ├── routes/             authRoutes, itemRoutes, claimRoutes
│   ├── utils/              AppError, asyncHandler, generateToken, constants
│   ├── tests/              api.test.js
│   └── server.js
├── docs/                   Postman collection
└── README.md
```

Key design decisions
- **Central error handling**: controllers `throw new AppError(msg, status)`; one middleware converts it, Mongoose validation errors, bad ObjectIds (400) and duplicate keys (409) into `{ success: false, message }`.
- **Ownership checks** live in controllers (`item.reportedBy.equals(req.user._id)`), never trusting client-supplied owner ids.
- **Duplicate claims** are prevented twice: a controller check (friendly 409) and a unique compound index on `(item, claimant)` (race-proof).
- **Images** are compressed in the browser (max 800px JPEG) and stored as data URLs in MongoDB, so no external service is needed. Cloudinary could replace this later.
- `Claim.owner` duplicates `Item.reportedBy` so "claims received" is a single indexed query.

## Setup
Prerequisites: Node 20.19+ (or 22.12+), a MongoDB instance (local or Atlas). Vite 8 requires this Node version range.

```bash
# backend
cd backend
npm install
cp .env.example .env        # then edit MONGO_URI and JWT_SECRET
npm run dev                 # http://localhost:5000  (check /api/health)

# frontend (new terminal)
cd frontend
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

## Demo walkthrough
1. Open Browse and search or filter for a lost or found report.
2. Open an item to see its details. Register a second account and submit a claim on a found item.
3. Sign in as the report owner, review the received claim, then accept or reject it.
4. Open the dashboard to view report and claim activity; switch themes and reload to check that the preference persists.

The configured MongoDB database currently contains three clearly labeled sample reports (`Demo: Navy water bottle`, `Demo: USB-C charger`, and `Demo: Key ring with green tag`). They are associated with the account that owns the existing report. A fresh database is not automatically seeded; register and create reports to try the app locally. No public demo URL is deployed yet.

## Screenshots
These screenshots show the login page, dashboard, searchable browse page, lost/found report forms, and claims workflow. Account and claimant contact details have been redacted for the public repository.

<p align="center">
  <img src="docs/screenshots/01-login.png" alt="FoundIt login page" width="49%" />
  <img src="docs/screenshots/02-dashboard.png" alt="FoundIt dashboard" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshots/03-browse-items.png" alt="Browse and filter lost and found items" width="49%" />
  <img src="docs/screenshots/04-report-lost.png" alt="Lost item report form" width="49%" />
</p>
<p align="center">
  <img src="docs/screenshots/05-report-found.png" alt="Found item report form" width="49%" />
  <img src="docs/screenshots/06-claims.png" alt="Claims page with contact details redacted" width="49%" />
</p>

### Environment variables
`backend/.env`: `MONGO_URI`, `JWT_SECRET`, `PORT=5000`, `CLIENT_URL` (the frontend origin, for CORS).
`frontend/.env`: `VITE_API_URL` (e.g. `http://localhost:5000/api`).
Real `.env` files are git-ignored; only `.env.example` files are committed.

## API documentation
All responses are JSON: `{ success: true, data }` or `{ success: false, message, errors? }`. Protected routes need `Authorization: Bearer <token>`.

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | – | `{ name, email, password }` → 201 `{ token, user }`; 409 duplicate email |
| POST | `/api/auth/login` | – | `{ email, password }` → 200; 401 on bad credentials |
| GET | `/api/auth/me` | ✔ | Current user |
| GET | `/api/items` | – | Query: `q`, `type`, `category`, `status`, `reportedBy`, `page`, `limit` |
| GET | `/api/items/:id` | – | One item (404 if missing, 400 if malformed id) |
| POST | `/api/items` | ✔ | Create lost/found report |
| PUT | `/api/items/:id` | ✔ owner | Update (403 for non-owners) |
| DELETE | `/api/items/:id` | ✔ owner | Delete item and its claims |
| POST | `/api/claims` | ✔ | `{ itemId, message }`; 409 duplicate, 403 own item, 400 lost/unavailable item |
| GET | `/api/claims/my` | ✔ | Claims I made (finder email shown only once accepted) |
| GET | `/api/claims/received` | ✔ | Claims on my items |
| PUT | `/api/claims/:id` | ✔ owner | `{ status: "accepted" \| "rejected" }` |

A Postman collection is in `docs/FoundIt.postman_collection.json` (import it, set `baseUrl`).

## Testing

**Automated API tests** (`cd backend && npm test`) cover: registration, password hashing, duplicate email, invalid input, login success / wrong password / unknown email, `/me` token checks, item creation + validation, spoofed `reportedBy`, search and filters, get by id (200/404/400), owner-only edit and delete (403), claim creation and validation, duplicate-claim prevention, own-item and lost-item claims, hidden contact details, accept / reject, authorization, auto-rejection of other claims, and cascade delete.
Note: the first run downloads a MongoDB binary for `mongodb-memory-server`, so it needs internet access.

**Browser checks completed (12 Dec 2026):** the browse and dashboard pages render without console errors; switching themes persists after refresh; an invalid report shows field errors; a temporary lost report was created, edited, and deleted, and the dashboard returned to zero reports.

**Still to check in a browser:** mobile drawer and narrow-screen layout, registration/login redirect flow, optional image upload, and the complete claim flow with two accounts. The API suite separately covers claim submission, duplicate prevention, accept/reject, and authorization.

**Verified in this workspace (12 Dec 2026):** `frontend`: `npm run build` completed the Vite 8 production build, and its production dependency audit reported 0 vulnerabilities. The backend's production dependency audit also reported 0 vulnerabilities after upgrading Mongoose to 9.13.4. The full backend audit reported 20 moderate findings in development/test dependencies and no critical findings after upgrading `mongodb-memory-server`. A live, read-only connection to the configured MongoDB database succeeded and returned a successful ping. The `users`, `items`, and `claims` collections and expected unique indexes are present. Read-only consistency checks found no reports with missing owners, no claims with missing item/user references, and no duplicate item/claimant pairs. The database contained 2 users, 1 item, and 1 claim at check time. A temporary server using the upgraded Mongoose runtime returned successful `/api/health` and `/api/items` responses; it returned one existing item, and the temporary server was stopped. A standalone test verified that Mongoose 9 can connect to the MongoDB 7.0.14 test binary and initialize model indexes. The full Jest suite is **not verified after the dependency upgrade**: two reruns remained silent, one for over a minute, and were stopped; an earlier run against the cached MongoDB 6.0.14 binary failed the Mongoose 9 handshake. The fixture now requests MongoDB 7.0.14. Browser checks covered theme persistence, report validation, and lost-report creation/edit/deletion; temporary browser data was deleted.

### Known limitations
- Images are stored as base64 in MongoDB (fine for a demo; use object storage at scale).
- JWT is kept in `localStorage` (simple, but exposed to XSS; httpOnly cookies would be stronger).
- The owner of an item can see a claimant's email in received claims before deciding; claimant-facing owner email remains hidden until acceptance.
- Image input is length-limited but the API does not validate that it is a supported image data URL. The UI compresses uploaded images before submission.
- Configure `NODE_ENV=production` when deploying so unexpected 500 responses do not include development error details.
- No email notifications, password reset, rate limiting or report moderation.
- The browse search uses regex matching, not a full-text index.
- No frontend automated tests; the UI is tested manually.

## AI development experience
FoundIt received assistance from both the Code0 VS Code extension and ChatGPT/Codex in separate activities. The Code0 examples below are specific extension sessions; they are not a claim that Code0 produced the entire application. Project checks and edits performed with ChatGPT/Codex are identified separately.

### Code0 activities
Code0 was used with the user's approval to send project context through the connected OpenRouter provider. The extension displayed a notice that free-model providers may retain prompts or use them for training.

1. **Frontend debugging (Code0):** Code0 suggested checking Vite's dependency optimization after the blank page appeared. **Verification:** React optimized module requests showed `504 Outdated Optimize Dep`; restarting Vite with `--force` restored the browse page, which rendered without console errors.
2. **Architecture review (Code0):** Code0 summarized the frontend/backend structure and API boundaries. **Verification:** The summary was compared with the actual routes, models, controllers, React pages, and API tests. The API suite passed before the Mongoose upgrade; its post-upgrade status is recorded above.
3. **MongoDB and security review (Code0):** Code0 flagged dependency and input/privacy concerns. **Verification:** A read-only Atlas ping, collection/index inspection, and reference-integrity checks succeeded; dependency audits found no critical findings after updates. The Mongoose and in-memory MongoDB dependency updates were later made with ChatGPT/Codex assistance, separately from Code0.

### Other AI assistance
ChatGPT/Codex also assisted with project maintenance and documentation in this conversation, including dependency updates, renaming the `client`/`server` folders to `frontend`/`backend`, adding demo records and illustrations, and updating the README and screenshots. These contributions are distinct from the Code0 activities above.

## Deployment
**Source repository:** [github.com/Atif0311/foundit-mern](https://github.com/Atif0311/foundit-mern).

**Live application:** Not deployed yet. The frontend and backend run locally, and the backend connects to MongoDB Atlas. Suggested deployment path: MongoDB Atlas + Render (backend, set the env vars above) + Vercel/Netlify (frontend, set `VITE_API_URL`).
