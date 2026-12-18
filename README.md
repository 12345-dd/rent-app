# Family Rent Manager

A mobile-first web app for managing rented rooms across several houses: tenants, monthly
rent and electricity bills, payments, notice, move-out and deposit settlement.
Built with MongoDB, Express, React and Node.js (MERN).

> This README covers setup. It will be expanded as more modules are built.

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
cp .env.example .env      # then edit .env: set JWT_SECRET and APP_PASSWORD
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

## Logging in

There is no sign-up and no per-person password. Everyone types **their name** and the shared
**APP_PASSWORD** from `server/.env`. The first time a name is used, that person is created, so
records can show who received a payment or entered a reading. Names are matched ignoring
capital letters and extra spaces ("papa" and "Papa" are the same person).

## Project structure (modular monolith)

One server and one client, each split into **modules**: one folder per
feature, holding everything that feature needs. A module exposes a public
`index.js`; other code imports only from that file, never from files inside
another module. Shared building blocks with no feature knowledge live in
`shared/`.

```
server/
  server.js              starts the app: connect DB, then listen
  src/app.js             Express app (no DB, no listen; importable by tests)
  src/routes.js          mounts every module's routes under /api
  src/config/            env validation, DB connection
  src/shared/            errors, validate + errorHandler, transactions, Zod helpers
  src/modules/
    auth/                login, JWT, requireAuth, User model
    houses/              houses + rooms
      index.js             public API of the module
      *.model.js           Mongoose models
      *.validators.js      Zod schemas for requests
      *.routes.js          URL -> validate -> controller
      *.controller.js      thin: read request, call service, send response
      *.service.js         business rules (the part unit tests target)

client/src/
  main.jsx               providers (React Query, router, auth)
  app/                   routes, layout (sidebar, top bar, mobile nav), 404
  shared/                api client, UI parts (Button, Modal…), money/date utils
  modules/
    auth/  dashboard/  houses/
      index.js             public API (pages, hooks other code may use)
      api.js  queries.js  schemas.js  components/  pages/
```

Adding a feature = adding a module folder, mounting its routes in
`server/src/routes.js`, and its pages in `client/src/app/App.jsx`.

## API conventions

- Success: `{ "success": true, "data": ... }`
- Error: `{ "success": false, "message": "..." }` (from one central error handler)
- Every route except `POST /api/auth/login` requires `Authorization: Bearer <token>`.
