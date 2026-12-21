# Family Rent Manager

A mobile-first web app for renting out rooms across several houses: families moving in,
monthly rent and electricity bills, payments, notice, move-out and deposit settlement.
It replaces a paper notebook and is used by two people (a father and son); tenants have no
accounts. Built with MongoDB, Express, React and Node.js (MERN).

## Features

| Module | What it does |
| --- | --- |
| **Houses & rooms** | Houses (row house with rooms, or a single flat) and rooms on the ground to 3rd floor. A colour-coded grid shows who lives where: occupied, vacant, on notice. |
| **Tenants & move-in** | A multi-step move-in form for a **new** family or one that was **already living here before the app** (with their old dues). Family members, emergency contact, ID proof (type and last 4 digits only, no photo). |
| **Monthly billing** | One screen per house: enter each room's meter reading, preview, generate. Rent + electricity (room submeter: units × the house rate; shared house: the main meter's (reading now − last reading) × the house rate, split per room or per person; a room in a shared house, such as the ground floor, can have its own meter with its own rate per unit) + extra charges. Printable bill with bill number and amount in words. |
| **Payments & ledger** | Record cash/UPI payments (part or advance). Each family has a statement with a running balance. Money pays old dues first, then the oldest bill. |
| **Dashboard** | Rooms filled, rent due and collected this month, how much is owed and late, deposits held, bills that should have been made, each family's rent status, a 6-month due vs collected chart and recent payments. A month-end report (who paid, who still owes, money received) to save as a PDF, highlighted on the last two days of the month. |
| **Notice, move-out & past tenants** | Record a notice (last day = notice date + notice period, editable). Move-out makes the final bills, takes deductions from the deposit and records the refund. Past tenants keep their full history. |

## How the money works

- **All money is stored as whole paise** (₹6,500.50 → `650050`), so there are no rounding errors.
  It is converted to rupees only for display, in Indian format (₹6,500.50).
- **A balance is never stored.** It is always calculated:

  ```
  balance = openingBalance + sum(bills.total) − sum(payments.amount)
  ```

  Positive means the family owes; negative means they paid ahead. A bill never copies unpaid
  amounts from earlier bills.
- **Rent is paid in arrears, by rent month.** A family's rent month runs from the day they moved
  in: someone who moved in on 6 November has months 6 Nov – 5 Dec, 6 Dec – 5 Jan, and so on.
  The "November bill" can be made from 6 December, once that month is complete, and is due on their
  due day in December. Each bill is for a full month at full rent.
- **Bills are made month by month.** A month can't be billed while an earlier one is unbilled.
  The dashboard lists bills whose due date has passed but that were never made.
- **Move-out** bills every unbilled month up to the day the family leaves. The last month is
  pro-rated by days (left on 15 Dec, month 6 Dec – 5 Jan: rent × 10/31), and the final
  electricity reading is charged with it. Then:

  ```
  refund = deposit − balance − final bills − deductions
  ```

  If the deposit doesn't cover everything, move-out is refused until the rest is paid.
- **Move-in and move-out each run in one MongoDB transaction.** Either everything is saved (tenancy,
  room status, bills, settlement) or nothing is.

## Requirements

- Node.js 20 or newer
- MongoDB
  - **Development:** a normal local MongoDB install is enough.
  - **Production:** MongoDB Atlas. Move-in and move-out use transactions, which need a replica set
    (every Atlas cluster is one). Locally, without one, the server prints a warning and runs those
    steps without a transaction. With `NODE_ENV=production` it refuses to start instead.

### Local MongoDB on Windows (one-time setup)

1. Install **MongoDB Community Server** (MSI, "Complete", keep **Install MongoD as a Service** ticked):
   https://www.mongodb.com/try/download/community
2. Use `mongodb://127.0.0.1:27017/rent-manager` as `MONGODB_URI` in `server/.env`.
3. To look at the data, connect MongoDB Compass to `mongodb://127.0.0.1:27017`.

## Setup

```bash
# 1. Server
cd server
npm install
cp .env.example .env      # then edit .env: set JWT_SECRET, APP_PASSWORD and APP_USERS
npm run dev               # API on http://localhost:5000

# 2. Client (second terminal)
cd client
npm install
npm run dev               # app on http://localhost:5173
```

Generate a JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Every setting is explained in [`server/.env.example`](server/.env.example). The real `.env` is
git-ignored and must never be committed.

## Logging in

There is no sign-up and no per-person password. Only the people listed in **APP_USERS**
in `server/.env` (at most 4) can log in: they type **their name** and the shared
**APP_PASSWORD**. Any other name gets "Wrong name or password", the same message as a wrong
password, so nobody can guess which names are allowed. Names are matched ignoring capital
letters and extra spaces ("papa" and "Papa" are the same person). Removing a name from
APP_USERS and restarting the server locks that person out at once, even if they are logged in.

"Received by" on a payment is picked from a list of the same APP_USERS names (the server
refuses any other name). The login page still asks for the name to be typed, so the names
are never shown to someone who isn't logged in.

Under each person's name the app shows **Admin** for the names in **APP_ADMINS** (for example
`APP_ADMINS=Mayur`) and **Family member** for everyone else. It is only a label: everyone can
do the same things. A name in APP_ADMINS that isn't in APP_USERS stops the server with a clear
message, and a change shows after a restart, without logging in again.

Every save (house, room, move-in, family details, rent terms, notice, bills, payment,
move-out), every delete and log out first asks "Are you sure?". Dropdowns are the app's own
list, not the browser's: a bottom sheet on phones, a list under the field on computers.

## Tests

The business rules are pure functions (no database, no clock) in `*.calc.js` files, so they
can be unit tested directly. The tests use Node's built-in test runner, so no test library is
needed.

```bash
cd server
npm test
```

| Test file | Covers |
| --- | --- |
| `modules/billing/billing.calc.test.js` | rent months (incl. months shorter than the start day), full and pro-rated rent, submeter electricity, main meter units × rate, shared-meter split (no paisa lost), due dates, missing bills, next bill |
| `modules/payments/ledger.calc.test.js` | the balance formula, payments paying old dues then oldest bills, advances, days late, the running statement |
| `modules/moveout/settlement.calc.test.js` | final bills up to the move-out day, pro-rating the last month, refund / shortfall / advance returned |
| `shared/utils/date.test.js` | "today" in India (not UTC), month and day arithmetic, leap years |

The client is checked with `npm run lint` in `client/`.

## Security

- Every API route except login requires a JWT (`Authorization: Bearer <token>`). The check is
  mounted once in `server/src/routes.js`, so a new route can't be left unprotected by mistake.
- Every request body, query and URL id is validated with Zod on the server. Forms are also
  validated with Zod in the browser.
- ID proofs: only the type and the **last 4 digits** are stored, never a full Aadhaar number
  and never a photo of the card.
- Mobile numbers are exactly 10 digits starting with 6–9. The boxes take digits only and drop
  a typed or pasted `+91` / `0`; the server checks the same rule.
- Secrets live in `server/.env` only.

## Project structure (modular monolith)

One server and one client, each split into **modules**: one folder per feature, holding
everything that feature needs. A module exposes a public `index.js`; other code imports only
from that file, never from files inside another module. When a module needs another to check
something without creating an import cycle, it registers a guard. For example, payments
registers "nothing paid toward this bill" with billing, so billing can refuse to delete such a
bill without importing payments. Shared building blocks with no feature knowledge live in
`shared/`.

```
server/
  server.js              starts the app: connect DB, then listen
  src/app.js             Express app (no DB, no listen; importable by tests)
  src/routes.js          mounts every module's routes under /api, behind requireAuth
  src/config/            env validation, DB connection
  src/shared/            errors, validate + central errorHandler, transactions, Zod helpers,
                         private file storage, date and money utils
  src/modules/
    auth/                login, JWT, requireAuth, User model
    houses/              houses + rooms
    tenancies/           tenants (families), move-in, rent terms, notice
    billing/             meter readings, monthly bills, bill numbers
    payments/            payments, ledger, rent status
    dashboard/           home-screen figures (reads the other modules, stores nothing)
    moveout/             final bills, deposit settlement, closing a tenancy
      index.js             public API of the module
      *.model.js           Mongoose models
      *.validators.js      Zod schemas for requests
      *.routes.js          URL -> validate -> controller
      *.controller.js      thin: read request, call service, send response
      *.service.js         business rules that need the database
      *.calc.js            pure business maths (unit tested)

client/src/
  main.jsx               providers (React Query, router, auth)
  app/                   routes, layout (sidebar, top bar, phone bottom bar), 404
  shared/                api client, UI parts (Button, Modal…), money/date utils
  modules/
    auth/ dashboard/ houses/ tenancies/ billing/ payments/ moveout/
      index.js             public API (pages, hooks other modules may use)
      api.js  queries.js  schemas.js  components/  pages/
```

Adding a feature means adding a module folder, mounting its routes in `server/src/routes.js`, and
adding its pages in `client/src/app/App.jsx`.

## API

- Success: `{ "success": true, "data": ... }`
- Error: `{ "success": false, "message": "..." }` (from one central error handler)
- Every route except `POST /api/auth/login` requires `Authorization: Bearer <token>`.

```
POST   /api/auth/login                      GET    /api/auth/me

GET    /api/houses                          POST   /api/houses
GET    /api/houses/:id                      PATCH  /api/houses/:id
DELETE /api/houses/:id                      GET    /api/houses/:id/rooms
POST   /api/rooms                           PATCH  /api/rooms/:id

POST   /api/tenancies/move-in
GET    /api/tenancies?status=active,notice,closed
GET    /api/tenancies/:id                   PATCH  /api/tenancies/:id          (rent terms)
POST   /api/tenancies/:id/notice            DELETE /api/tenancies/:id/notice   (cancel)
POST   /api/tenancies/:id/settlement-preview
POST   /api/tenancies/:id/move-out
PATCH  /api/tenants/:id

GET    /api/billing/sheet?house=&month=     GET    /api/billing/overdue
POST   /api/billing/preview                 POST   /api/billing/generate
GET    /api/bills?month=&house=             GET    /api/bills/:id
DELETE /api/bills/:id                       (newest bill of a family only)

GET    /api/payments?month=                 POST   /api/payments
DELETE /api/payments/:id                    GET    /api/payments/status
GET    /api/payments/ledger/:tenancyId

GET    /api/dashboard
```

`settlement-preview` is a POST, not a GET, because it needs a body: the move-out date, the
final meter reading and the deductions.

## Install as an app (PWA)

The client can be installed on a phone or computer and then opens from its own icon, full
screen, like a normal app. It is still the same website, so everyone sees the same data. It is
set up the same way as the HRMS portal (`vite-plugin-pwa`).

- **Install app** button: under the login form, in the sidebar (computer) and in the phone
  Menu. Where the browser allows it (Chrome/Edge, Android) it installs in one tap; on an
  iPhone it shows the steps (Safari: Share > **Add to Home Screen**). It hides itself once the
  app is installed.
- **New versions:** after you deploy, a card says **Update available** with **Reload now** /
  **Later**. It never reloads on its own, so a half-filled form is not lost. An open app
  checks for a new version every hour.

Installing only works from an **https://** address (or `localhost` on your own computer), so
other people's phones need the deployed site, not the dev server. Only the APP_USERS names can
log in on it.

How it works: `vite.config.js` holds the app's name, colours and icons (`public/pwa/`), and
`npm run build` writes the manifest and a service worker (`dist/sw.js`) that saves **only the
app's own files** (JS, CSS, fonts, icons), so the app opens fast and still opens without
internet (it then says it is offline). API answers are never saved on the device.
The service worker also runs during `npm run dev`, so you can install from there too; in dev it
saves only the start page, and your code still loads fresh on every reload.
The code is in `client/src/shared/pwa/`.

## Deploying (later)

- Use a MongoDB Atlas connection string for `MONGODB_URI` and set `NODE_ENV=production`.
- Set `CLIENT_ORIGIN` to the deployed client's URL, and build the client with
  `VITE_API_URL=https://<api-host>/api npm run build`.
- Host the client so every path (for example `/billing`) serves `index.html`, and serve
  `sw.js` with `Cache-Control: no-cache` so phones pick up new versions straight away.
