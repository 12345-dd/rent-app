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

## Project structure

```
server/
  server.js            starts the app: connect DB, then listen
  src/app.js           Express app (no DB, no listen; importable by tests)
  src/config/          env validation, DB connection
  src/utils/           AppError, runInTransaction
  src/models/          Mongoose models
  src/routes/          URL → middleware → controller
  src/controllers/     thin: read request, call a service, send response
  src/services/        business logic (billing, ledger, settlement…)
  src/middleware/      auth, validate, errorHandler
  src/validators/      Zod schemas for request bodies
client/src/
  api/                 axios instance + one file per resource
  pages/  components/  hooks/  context/  schemas/  utils/
```

## API conventions

- Success: `{ "success": true, "data": ... }`
- Error: `{ "success": false, "message": "..." }` (from one central error handler)
- Every route except `POST /api/auth/login` requires `Authorization: Bearer <token>`.
