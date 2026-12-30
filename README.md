# Galaxy of Wishes

deployed web on render 
galaxy-wishes.onrender.com


A PERN + TypeScript + Redux Toolkit app where users draw glowing neon stars, attach wishes, and watch them drift through a shared night sky.

## Features

- Minimal near-black navy sky (`#07090f`) with a faint Milky Way band, twinkling background stars, celestial dust, and occasional comets.
- Draw neon stars (`cyan`, `magenta`, `green`, `yellow`, `purple`) with a matching outer glow and bright core across the drawing canvas, galaxy sky, and wish popup.
- Users can add multiple stars, hover any star to slow it down and preview its wish, click to read the full wish, and track their latest star.
- Live floating wish count and public gallery (never exposes user emails or IDs).
- `bcrypt` password hashing + 7-day JWT stored in an `httpOnly` cookie.
- Client-side and server-side validation via `zod` with inline field errors.
- Redux Toolkit state management for auth and stars.

## Project Structure

```
server/src/
  config/       # env, Neon pool, schema.sql, initDb script
  models/       # SQL queries only (userModel, starModel)
  validators/   # Zod schemas & field-error formatter
  controllers/  # Request logic (authController, starController)
  routes/       # URL-to-controller mapping (authRoutes, starRoutes)
  middleware/   # JWT cookie auth & error handling
  types/        # Shared server TypeScript types
  app.ts        # Express app, helmet, CORS, production static serving
  server.ts     # Entry point with graceful shutdown

client/src/
  pages/        # GalaxyPage, LoginPage, SignupPage, CreateStarPage
  components/   # Navbar, GalaxyCanvas, DrawingCanvas, StarPopup, ProtectedRoute
  store/        # Redux Toolkit store, typed hooks, authSlice, starsSlice
  services/     # Fetch wrapper (fieldErrors), authService, starService
  hooks/        # useAuth, useStars (Redux selectors/dispatchers)
  utils/        # Client-side Zod validation (mirrors server rules)
  constants/    # Neon color palette & limits
  types/        # Shared client TypeScript types
```

## Ports

- **Development**:
  - Server API: `http://localhost:3000` (`PORT=3000`)
  - Client (Vite): `http://localhost:5173` (proxies `/api` → `http://localhost:3000`)
- **Production**:
  - Server listens on `process.env.PORT` (assigned by your host, fallback `3000`).
  - When `NODE_ENV=production` and `client/dist/` exists, Express automatically serves the built client with SPA fallback (single-origin deployment). For separate hosting, set `CLIENT_URL` on the server and `VITE_API_URL` on the client.

## Setup & Run

### 1. Server

```bash
cd server
npm install
cp .env.example .env
```

Fill in `server/.env`:
- `DATABASE_URL` — your Neon PostgreSQL **pooled** connection string
- `JWT_SECRET` — a long random string (choose your own im not telling mine )

Apply the database schema and start the dev server:

```bash
npm run db:init
npm run dev
```

### 2. Client

In a second terminal:

```bash
cd client
npm install
cp .env.example .env   # optional for local dev
npm run dev
```

Open `http://localhost:5173`.

## Production Build & Start

```bash
cd client && npm run build
cd ../server && npm run build && NODE_ENV=production npm start
```

## Validation Rules (Client + Server via Zod)

- **Login**: valid email (max 254 chars), non-empty password (max 128 chars).
- **Signup**: valid email (max 254 chars), password 8–128 chars with at least one letter and one number.
- **Create Star**:
  - `drawing`: 1–200 strokes, 1–1000 points per stroke, max 5000 total points, coordinates clamped to `[0, 320]`.
  - `color`: one of `#00f0ff`, `#ff2bd6`, `#39ff14`, `#ffe600`, `#b44cff`.
  - `wish`: trimmed, 1–280 characters.

All validation failures return structured JSON: `{ error, fieldErrors }`.

## API Endpoints

| Method | Path | Auth | Description |
| --- | --- | --- | --- |
| GET | `/api/health` | Public | Server health check |
| POST | `/api/auth/signup` | Public | Create account (bcrypt + 7d JWT httpOnly cookie) |
| POST | `/api/auth/login` | Public | Log in (sets 7d JWT httpOnly cookie) |
| POST | `/api/auth/logout` | Public | Clear auth cookie |
| GET | `/api/auth/me` | Protected | Current user + `hasStar` flag |
| GET | `/api/stars` | Public | All stars (no user emails or user IDs returned) |
| GET | `/api/stars/mine` | Protected | Current user's stars, newest first |
| GET | `/api/stars/:id/edit` | Protected | Fetch one of the logged-in user's stars for editing (`404` if missing/not owner) |
| POST | `/api/stars` | Protected | Create a new star (up to 4 per user; returns `403` when limit is reached) |
| PUT | `/api/stars/:id` | Protected | Update drawing, color, and wish for the logged-in user's own star |
| DELETE | `/api/stars/:id` | Protected | Delete the logged-in user's own star (`204`, `404` if missing/not owner, `401` if logged out) |
