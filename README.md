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
React 18, Vite 8, Tailwind CSS 3, React Router 7, Axios, Lucide React · Node.js, Express 4 · MongoDB, Mongoose 8 · JWT (`jsonwebtoken`), `bcryptjs` · Jest, Supertest, mongodb-memory-server.

## Architecture
```
FoundIt/
├── client/                 React + Vite
│   └── src/
│       ├── components/     Reusable UI (ItemCard, ItemForm, Badges, Spinner, EmptyState, ...)
│       ├── context/        AuthContext, ThemeContext, ToastContext
│       ├── hooks/          useDebounce
│       ├── layouts/        AppLayout (sidebar + header)
│       ├── pages/          Browse, ItemDetail, ReportItem, EditItem, Claims, Dashboard, AuthPage
│       ├── services/       api.js (Axios instance, JWT interceptor, error helper)
│       └── utils/          formatting, image compression
├── server/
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
cd server
npm install
cp .env.example .env        # then edit MONGO_URI and JWT_SECRET
npm run dev                 # http://localhost:5000  (check /api/health)

# frontend (new terminal)
cd client
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

### Environment variables
`server/.env`: `MONGO_URI`, `JWT_SECRET`, `PORT=5000`, `CLIENT_URL` (the frontend origin, for CORS).
`client/.env`: `VITE_API_URL` (e.g. `http://localhost:5000/api`).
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

**Automated API tests** (`cd server && npm test`) cover: registration, password hashing, duplicate email, invalid input, login success / wrong password / unknown email, `/me` token checks, item creation + validation, spoofed `reportedBy`, search and filters, get by id (200/404/400), owner-only edit and delete (403), claim creation and validation, duplicate-claim prevention, own-item and lost-item claims, hidden contact details, accept / reject, authorization, auto-rejection of other claims, and cascade delete.
Note: the first run downloads a MongoDB binary for `mongodb-memory-server`, so it needs internet access.

**Browser checks completed (12 Dec 2026):** the browse and dashboard pages render without console errors; switching themes persists after refresh; an invalid report shows field errors; a temporary lost report was created, edited, and deleted, and the dashboard returned to zero reports.

**Still to check in a browser:** mobile drawer and narrow-screen layout, registration/login redirect flow, optional image upload, and the complete claim flow with two accounts. The API suite separately covers claim submission, duplicate prevention, accept/reject, and authorization.

**Verified in this workspace (12 Dec 2026):** `server`: `npm test -- --runInBand` passed all 22 API tests. `client`: `npm run build` completed the Vite 8 production build. Local smoke checks returned HTTP 200 for the frontend, `/api/health`, and `/api/items`. Browser create/edit/delete checks used the local API and the temporary report was removed. A connection attempt to the configured `MONGO_URI` failed with `MongooseServerSelectionError`, so persistent MongoDB access is unavailable from this workspace. The earlier `npm audit` check reported 0 vulnerabilities after the client dependency updates.

### Known limitations
- Images are stored as base64 in MongoDB (fine for a demo; use object storage at scale).
- JWT is kept in `localStorage` (simple, but exposed to XSS; httpOnly cookies would be stronger).
- No email notifications, password reset, rate limiting or report moderation.
- The browse search uses regex matching, not a full-text index.
- No frontend automated tests; the UI is tested manually.

## Code0 usage
_Code0 activity documentation is pending._ The extension is installed and signed in, and OpenRouter now reports connected. Before the first chat, CodeZero displayed a consent notice saying repository context is sent to OpenRouter and free-model providers may retain prompts or use them for training; that notice is awaiting user approval. The VS Code panel also reports no repository connected to the team graph. No Code0-assisted coding result is claimed until a review completes. Then document 3–5 genuine activities, independent checks, and outcomes here.

## Deployment
Not deployed. The configured MongoDB URI is currently unreachable, and no GitHub remote or GitHub CLI/connector is available in this workspace, so the public `foundit-mern` repository could not be created or pushed. Suggested path after connecting accounts: MongoDB Atlas + Render (server, set the env vars above) + Vercel/Netlify (client, set `VITE_API_URL`).
