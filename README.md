# Internship Application Tracker

A small MERN app that helps students track internship applications, their stage and their deadlines in one place.

**The problem:** students apply to many internships at once, and deadlines, stages and notes end up scattered across emails and chats. This app keeps them in one place and shows what is due next.

## Features

- **Dashboard:** counts per status, plus the deadlines due today or within the next 7 days.
- **Light and dark mode:** follows the system setting at first, then remembers the student's choice.
- **Applications list:** search by company or role, filter by status, sort by deadline. Search, filter and sort are kept in the URL, so a view can be bookmarked.
- **Add and edit:** one form for both, checked in the browser and again on the server, with error messages under each field.
- **Status changes that follow the rules:** each card offers only the statuses it may move to next, and the server refuses anything else.
- **Deadline highlighting:** "Overdue", "Due today", "Due tomorrow" and "Due in N days" labels.
- **Delete confirmation:** a dialog that works with the keyboard.
- **Loading, empty and error states** on every page, with "Try again" where it helps.
- **Mobile friendly:** one-column layout on phones, 44px tap targets, and inputs that don't make phones zoom in.
- **Accessible:** labelled inputs, a skip link, visible keyboard focus, and status and deadline labels that use text as well as colour. Status changes are announced to screen readers.

## Screenshots

![Dashboard with status counts and upcoming deadlines](docs/screenshots/dashboard.png)

![Applications list with search, filter and sort](docs/screenshots/applications.png)

![application form](docs/screenshots/form.png)

![The app on a phone-sized screen](docs/screenshots/mobile.png)

## Technologies

| Part | Technology |
| --- | --- |
| Runtime | Node.js 20.19 or later (developed on 22) |
| Server | Express 5.3, Mongoose 9.13 (MongoDB driver 7), dotenv 16 |
| Dev server | `node --watch` (built into Node, no nodemon) |
| Database | MongoDB, local or Atlas |
| Tests | Jest 30, Supertest 7 |
| Client | React 19, React Router 7, Vite 7, plain CSS |

## Architecture

```
/server
  server.js            loads .env, connects to MongoDB, starts listening
  app.js               builds the Express app (imported by the tests)
  config/db.js         connect / disconnect
  models/Application.js schema + status rules (STATUSES, TRANSITIONS, canTransition)
  routes/              URL → controller table
  controllers/         request handling
  middleware/          validateObjectId, notFound, errorHandler
  utils/               HttpError, date helpers (start of today in UTC)
  tests/               Jest + Supertest API tests
/client
  vite.config.js       dev proxy: /api → http://localhost:5000
  src/api/             fetch wrapper, one function per endpoint, status list
  src/components/      cards, badges, form, dialog, loading/empty/error states
  src/pages/           Dashboard, Applications, New, Edit
/docs/screenshots      README images
```

**How a request flows.** A page calls a function in `client/src/api/`. In development, the Vite dev server forwards `/api/...` to Express, so the browser only ever talks to one origin and no CORS setup is needed. On the server, a request then passes through these steps:

1. **Route:** `routes/applications.js` picks the controller.
2. **Middleware:** `validateObjectId` checks the id on `/:id` routes.
3. **Controller:** the function for that endpoint handles the request.
4. **Model:** Mongoose validates the data and talks to MongoDB.

If something goes wrong, `errorHandler` turns it into JSON.

**Where the status rules live.** The server's `models/Application.js` holds the only rules that are enforced. The client keeps a copy in `src/api/statuses.js`, but only to decide which options to show. If that copy ever drifts, the server still answers 409 and the page shows the message.

**Errors.** Every error response has the same shape:

```json
{ "error": { "message": "Validation failed", "details": { "company": "Company is required" } } }
```

`details` appears only for validation errors.

**Separate test databases.** The tests use the host and credentials from `MONGODB_URI_TEST`, but each test file creates its own temporary database. The name is the database name from that URI plus a random suffix, for example `internship-tracker-test_3fa9c1`, always under 38 characters. Collections are emptied before every test, and the temporary database is dropped when the file finishes. So overlapping test runs never share or wipe each other's data, and the database named in the URI is never touched. `tests/setup.js` refuses to run if `MONGODB_URI_TEST` is missing or is the same as `MONGODB_URI`.

## Getting started

git clone https://github.com/sohamghodake/code0
cd frigga

### Prerequisites

- Node.js 20.19.0 or later, with npm. On WSL, install Node inside WSL (for example with nvm), so the Windows npm isn't used.
- A MongoDB database, either local or on MongoDB Atlas.

### Set up environment variables

```bash
cp server/.env.example server/.env
```

Then edit `server/.env`:

| Variable | Meaning |
| --- | --- |
| `PORT` | API port (default 5000; the client proxy expects 5000) |
| `MONGODB_URI` | Database used by the app |
| `MONGODB_URI_TEST` | Must be **different** from `MONGODB_URI`. The tests use its host and credentials to create and then drop temporary `<name>_<random>` databases |

`.env` is ignored by git. Never commit it.

### Install and run

```bash
npm install --prefix server
npm install --prefix client

# Terminal 1: API on http://localhost:5000
cd server && npm run dev

# Terminal 2: client on http://localhost:5173
cd client && npm run dev
```

Open http://localhost:5173.

### Run the tests

```bash
npm test --prefix server
```

This runs the API tests: create, read, update and delete, validation, status rules (including two changes at the same time), stats and error handling.

Notes on the test databases:

- **The test user needs permission to create and drop databases**, because every test file makes a new `<name>_<random>` database. On a local MongoDB without authentication this just works. On MongoDB Atlas, a user limited to one named database gets "not authorized" errors, because Atlas permissions can't be scoped to a name prefix. A role that covers any database, such as `readWriteAnyDatabase`, works, but it can also write your main database. Use a separate Atlas project or cluster for tests if that matters to you.
- **An interrupted run can leave a database behind.** A run stopped with Ctrl+C or a crash never reaches the cleanup step, so a `<name>_<random>` database stays. Delete it by hand, for example in `mongosh` with `use <name>_<random>` then `db.dropDatabase()`, or in Atlas under Browse Collections.

### Production build of the client

```bash
npm run build --prefix client
```

The output goes to `client/dist/`. Deployment is out of scope for this project.

## API reference

All routes are under `/api/applications`. Request and response bodies are JSON.

| Method | Path | What it does | Success |
| --- | --- | --- | --- |
| GET | `/` | List applications | 200, an array |
| GET | `/stats` | Counts per status and upcoming deadlines | 200 |
| GET | `/:id` | One application | 200 |
| POST | `/` | Create an application | 201 |
| PUT | `/:id` | Edit fields (not the status) | 200 |
| DELETE | `/:id` | Delete an application | 200, `{ message, id }` |
| PATCH | `/:id/status` | Change the status, body `{ "status": "Interview" }` | 200 |

**`GET /` query parameters**

- `search`: case-insensitive match on company or role.
- `status`: one of the six statuses.
- `sort`: `deadline` (soonest first) or `-deadline` (latest first). Applications without a deadline always come last. Without `sort`, the newest come first.

**`GET /stats` response**

```json
{
  "total": 4,
  "byStatus": { "Saved": 2, "Applied": 1, "Assessment": 0, "Interview": 0, "Offer": 1, "Rejected": 0 },
  "upcomingDeadlines": { "count": 1, "items": [ { "company": "Acme", "deadline": "2026-12-24T00:00:00.000Z", "...": "..." } ] }
}
```

`upcomingDeadlines` covers deadlines from the start of today (UTC) through the 7th day after today, soonest first. Offer and Rejected applications are left out.

**Application fields:**

| Field | Rules |
| --- | --- |
| `company` | Required, at most 100 characters |
| `role` | Required, at most 100 characters |
| `status` | One of the six statuses (see below) |
| `deadline` | Date, or `null` |
| `appliedDate` | Date, or `null` |
| `jobUrl` | Empty, or starting with `http://` or `https://` |
| `notes` | At most 2000 characters |

Every application also has `createdAt` and `updatedAt`.

**Error codes**

| Code | When |
| --- | --- |
| 400 | Validation failed, malformed id, unknown status, filter or sort, invalid JSON, a different status sent to PUT, or a starting status other than Saved or Applied |
| 404 | No application with that id, or an unknown route |
| 409 | A status change the rules don't allow, or one that lost a race with another change to the same application |
| 413 | Request body too large (over 100 kB) |
| 500 | Anything unexpected. It is logged on the server, and the response is a generic message |

## Status flow

```mermaid
stateDiagram-v2
    [*] --> Saved
    [*] --> Applied
    Saved --> Applied
    Applied --> Assessment
    Applied --> Interview
    Assessment --> Interview
    Interview --> Offer
    Saved --> Rejected
    Applied --> Rejected
    Assessment --> Rejected
    Interview --> Rejected
    Offer --> [*]
    Rejected --> [*]
```

| From | May move to |
| --- | --- |
| Saved | Applied, Rejected |
| Applied | Assessment, Interview, Rejected |
| Assessment | Interview, Rejected |
| Interview | Offer, Rejected |
| Offer | (final) |
| Rejected | (final) |

- **Starting status:** a new application starts as **Saved** (the default) or **Applied**.
- **Changing status:** only `PATCH /:id/status` changes it. `PUT /:id` refuses a different status with a 400.
- **Same status:** moving to the status an application already has returns 409.
- **Two changes at once:** the server saves a status change only if the status is still the one it checked. If two tabs change the same application at the same moment, one wins and the other gets 409. A final status like Offer can't be overwritten that way.
- **Applied date:** when an application becomes Applied (on create or through PATCH) and has no `appliedDate`, the server sets it to today. A date the student entered is never overwritten.

## Known limitations

- **Dates use UTC days.** Deadlines are stored as UTC midnight, and "today" means the current UTC day, both on the server (the 7-day window) and in the client (labels and dates). For students far from UTC, "today" switches a few hours before or after their local midnight.
- **No login or user accounts.** Everyone using the same database sees and edits the same list.
- **Audit warnings come only from test tools.** `npm audit` in `server/` reports 18 moderate warnings, all in Jest's dependencies. Jest is a dev dependency used only for running tests and isn't part of the running app. The app's runtime packages (Express, Mongoose, dotenv) and the client report 0 vulnerabilities. These warnings haven't been fixed.
- **No pagination.** The list loads every matching application at once, which is fine for one student's applications.
- **The client's copy of the status rules is display-only.** If it ever drifts from the server, the dropdown could offer a move the server then refuses with 409.
- **Development setup only.** The client reaches the API through the Vite proxy. There is no deployment setup.

## AI development experience

I built this project with the Code0 VS Code extension, using Claude Code as its AI provider. Code0 wrote most of the code from my spec, one phase at a time. I also used Claude separately to help plan the work, review Code0's output and draft documentation.

### 1. Planning the application
- **Code0 helped:** asked about unclear rules, then wrote a four-phase plan.
- **I verified:** the plan against my spec. I corrected the environment variable names and a rule that would have hidden deadlines due today.
- **Outcome:** status changes go through one endpoint, so the rules are checked in one place.

### 2. Building the API and fixing vulnerable packages
- **Code0 helped:** built the backend and reported 4 vulnerabilities.
- **I verified:** tested the endpoints with curl and ran `npm audit` to find the source.
- **Outcome:** upgraded to Mongoose 9 and replaced nodemon with Node's watch mode.

### 3. Debugging tests that failed at random
- **Code0 helped:** suggested that overlapping test runs were clearing the same database.
- **I verified:** [ran two test runs at once, before and after the fix].
- **Outcome:** each test file now uses its own temporary database.

### 4. Reviewing the code
- **Code0 helped:** its review found that two simultaneous status changes could both succeed. It wrote a failing test, then fixed it.
- **I verified:** read the fix and ran all 130 tests.
- **Outcome:** the second request now gets a 409.

### 5. Building the interface
- **Code0 helped:** built the React pages and dark mode, and warned that one colour would make button text hard to read.
- **I verified:** tested adding, editing, moving and deleting in the browser, in both themes.
- **Outcome:** a readable, responsive interface using plain CSS.