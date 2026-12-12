# Stubhouse: Event Ticket Booking System (MERN)

Visitors register, browse and search upcoming events, book tickets and cancel bookings. Admins add, edit and
delete events and add seats.

- **M**ongoDB with Mongoose
- **E**xpress 5 REST API with JWT authentication (Node.js, ES modules)
- **R**eact single-page app (Vite), styled with Tailwind CSS
- **N**ode.js 20+

## Run it locally

You need Node 20.19+ (or 22.12+), npm, and MongoDB (local install, or Docker).

### 1. Database
```bash
docker run -d --name stubhouse-mongo -p 27017:27017 mongo:7
```
No Docker? Install MongoDB Community Server, or create a free Atlas cluster and set `MONGODB_URI`.

### 2. Backend (terminal 1)
```bash
cd backend
npm install
npm run seed      # admin account + sample events
npm run dev       # http://127.0.0.1:8000
```

### 3. Frontend (terminal 2)
```bash
cd frontend
npm install
npm run dev       # http://localhost:5173 (proxies /api to the backend)
```

| Account | Email | Password |
|---|---|---|
| Admin (from the seed, local use only) | admin@example.com | admin12345 |
| User | register in the app | 8+ characters |

| Variable | Default | Purpose |
|---|---|---|
| `MONGODB_URI` | `mongodb://127.0.0.1:27017/stubhouse` | database |
| `JWT_SECRET` | random per start | set it to stay logged in across restarts |
| `PORT` | `8000` | API port |

## Tests
```bash
cd backend
npm test                  # unit tests: business rules, no database needed
npm run coverage          # same, with a coverage table
npm run test:integration  # needs MongoDB; uses the separate database stubhouse_test (MONGODB_URI_TEST)
cd ../frontend && npm test
```
See [docs/test-report.md](docs/test-report.md).

## API
Everything except register and login needs `Authorization: Bearer <token>`. Errors are `{"detail": "message"}`
with status 401, 403, 404, 409 or 422.

| Method and path | Who | Body or query |
|---|---|---|
| `POST /api/auth/register` | anyone | `{name, email, password}` |
| `POST /api/auth/login` | anyone | `{email, password}` returns `{token, user}` |
| `GET /api/events` | user | upcoming events, soonest first |
| `GET /api/events/search` | user | `name, venue, category, date_from, date_to, min_price, max_price` |
| `POST /api/events` | admin | `{code, name, venue, category, starts_at, ticket_price, seats_available}` |
| `PUT /api/events/:id` | admin | same, without seats |
| `DELETE /api/events/:id` | admin | |
| `POST /api/events/:id/add-seats` | admin | `{seats}` |
| `POST /api/events/:id/book` | user | `{tickets}` |
| `GET /api/bookings/me` | user | |
| `POST /api/bookings/:id/cancel` | owner | |

## Design
```
src/http/          Express routes, middleware, JSON presenters
src/services/      business rules (no Express or Mongoose imports)
src/repositories/  Mongoose implementations; tests use in-memory twins
```
- **No overselling.** Booking takes seats with one `findOneAndUpdate({_id, seatsAvailable: {$gte: n}}, {$inc: -n})`.
  Standalone MongoDB needs no transactions for this. If saving the booking then fails, the seats are returned.
- **Double cancel.** Cancel flips `confirmed -> cancelled` with a filter on `status: "confirmed"`; only one request
  can win, so seats come back once.
- **Money** is stored as whole paise. **Event codes** are stored upper-case under a unique index.
- **Seats** change only by booking, cancelling and add-seats; `PUT` ignores them.
- **Events with bookings cannot be deleted**, so booking records are never orphaned.
- **Admins** cannot be created through the public API.

### Known limitations
- Cancel marks the booking, then returns seats in a second step. A crash between them would lose those seats;
  MongoDB transactions (replica set) would remove that gap.
- Date filters use UTC dates. No pagination or login rate limiting. The token is kept in `localStorage`.

## Screenshots
| | |
|---|---|
| ![Login](docs/screenshots/01-login.png) | ![Events](docs/screenshots/02-events.png) |
| ![Booking](docs/screenshots/03-book.png) | ![Search](docs/screenshots/04-search.png) |
| ![My bookings](docs/screenshots/05-my-bookings.png) | ![Admin](docs/screenshots/06-admin.png) |
| ![Add event](docs/screenshots/07-add-event.png) | ![Mobile](docs/screenshots/08-mobile.png) |

These were captured from the same frontend against an earlier Python version of the API. Retake them against
this backend if you can.

## My AI Usage

### Tool
Claude (Anthropic), used as a coding agent.

### How it was used
I gave Claude the assessment brief and asked it to build the project. Claude chose the design, wrote the
tests and then the implementation for the services, wrote the Express/Mongoose layer and the React frontend,
and drafted this README. Commits it produced carry a `Co-Authored-By` trailer. Chat history is in [`prompts/`](prompts/).

Claude's sandbox had no MongoDB and could not install npm packages, so it ran the unit tests only. The
Express, Mongoose and integration code was never executed there.

### My reflection
<!-- Write this yourself before submitting: what you checked, changed and learned, and where AI helped or got in the way. -->
