# Deploying for free

Three free services, plus one free "pinger":

| Part | Where | Free plan |
|---|---|---|
| Database | MongoDB Atlas | Free cluster (M0): 512 MB, plenty for 22 families |
| API (`server/`) | Render | Free web service: sleeps after 15 min without visits |
| App (`client/`) | Vercel | Hobby: personal, non-commercial use |
| Keep-awake | UptimeRobot | Free: checks every 5 minutes |

```
Phone / computer ──> Vercel (the app) ──> Render (API) ──> Atlas (database)
                                             ^
                            UptimeRobot visits /api/health every 5 min
```

Use the **same region** for Render and Atlas (Singapore is the closest to India on both), so
every page of the app loads quickly.

---

## 0. Push the latest code

Commit and push to GitHub (`origin`, github.com/mayur-mav/project). Render and Vercel both
build from GitHub, and they rebuild by themselves on every later push.

---

## 1. MongoDB Atlas (database)

1. Sign up at **cloud.mongodb.com**. Create a project, e.g. `rent-manager`.
2. **Create** a cluster → choose **Free**. Provider **AWS**, region **Singapore
   (ap-southeast-1)**. Name it e.g. `rent-cluster`. Create.
3. **Database user** (Atlas asks right away, or *Security → Database Access*): username e.g.
   `rentapp`, click **Autogenerate Secure Password** and **copy it somewhere safe**. Role:
   *Read and write to any database*.
4. **Network Access** → *Add IP Address* → **Allow access from anywhere** (`0.0.0.0/0`).
   Render's free plan has no fixed IP address, so this is needed. The long generated
   password is what protects the database.
5. *Connect* → *Drivers* → copy the connection string. It looks like
   `mongodb+srv://rentapp:<db_password>@rent-cluster.abcde.mongodb.net/?retryWrites=true&w=majority&appName=rent-cluster`
   Make it yours:
   - replace `<db_password>` with the password from step 3
   - add the database name **`rent-manager`** after `.mongodb.net/`:

   `mongodb+srv://rentapp:PASSWORD@rent-cluster.abcde.mongodb.net/rent-manager?retryWrites=true&w=majority&appName=rent-cluster`

   This full string is your **Atlas URI**. Treat it like a password: never commit it or
   share it.

## 2. Start the live database empty

The live app starts with **its own, empty** database: your local data stays on your
computer and is not copied. On first use, log in and add the houses, rooms and families
there. Keep the Atlas URI in `server/.env` as `ATLAS_URI` (nothing reads that name; it's
there so you can paste it into Render).

(`npm run copy-to-atlas` exists for backups, below. It can also copy local data to an
empty Atlas database, if you ever decide you want that.)

## 3. Render (the API)

1. Sign up at **render.com** with GitHub. **New → Web Service** → pick the `project` repo.
2. Settings:
   | Field | Value |
   |---|---|
   | Name | `rent-manager-api` (becomes `https://rent-manager-api.onrender.com`) |
   | Region | **Singapore** |
   | Branch | `main` |
   | Root Directory | `server` |
   | Runtime | Node |
   | Build Command | `npm ci` |
   | Start Command | `npm start` |
   | Instance Type | **Free** |
3. **Environment Variables** (*Add from .env* works too, but **change these values**):
   | Key | Value |
   |---|---|
   | `NODE_ENV` | `production` |
   | `MONGODB_URI` | your Atlas URI |
   | `JWT_SECRET` | a new long random one, made with `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"` |
   | `APP_PASSWORD` | the family password (a strong one: this is now on the internet) |
   | `APP_USERS` | `Mayur, Ritesh, Santosh, Nandu` |
   | `APP_ADMINS` | `Mayur` |
   | `CLIENT_ORIGIN` | `http://localhost:5173` for now; you set the Vercel address in step 5 |

   Don't set `PORT`: Render sets it.
4. *Advanced* → **Health Check Path**: `/api/health`.
5. **Create Web Service**. The first build takes a few minutes. Then open
   `https://rent-manager-api.onrender.com/api/health` and you should see
   `{"success":true,"data":{"status":"ok"}}`.

   In production the server checks that the database supports transactions (Atlas does)
   and refuses to start otherwise. If the log says *Could not connect to MongoDB*, check the
   password in the URI and step 1.4.

## 4. Vercel (the app)

1. Sign up at **vercel.com** with GitHub. **Add New → Project** → import `project`.
2. **Root Directory**: `client` (click *Edit*). Framework: **Vite** (detected).
3. **Environment Variables**: `VITE_API_URL` = `https://rent-manager-api.onrender.com/api`
   (your Render address + `/api`).
   - It **must end in `/api`**. Without it every request goes to the wrong address and login
     fails.
   - Set its type to **Config**, not Secret. Vercel refuses a Secret whose name starts with
     `VITE_`, because those values end up in the app's code. That's fine here: it's only the
     API's public address. Never put a password in a `VITE_` setting.
4. **Deploy**. You get an address like `https://project-xyz.vercel.app`. A nicer one:
   *Settings → Domains*, e.g. `rent-manager-mayur.vercel.app`.

`client/vercel.json` already makes links like `/billing` work after a refresh, and tells
phones to check for a new version of the app on every open.

## 5. Connect the two

Render → your service → *Environment* → set `CLIENT_ORIGIN` to the Vercel address, e.g.
`https://rent-manager-mayur.vercel.app` → **Save** (Render restarts the API). Without this,
the browser blocks the app from talking to the API (a CORS error).

## 6. UptimeRobot (keep it awake)

1. Sign up at **uptimerobot.com** (free).
2. **New monitor** → type **HTTP(s)** → URL
   `https://rent-manager-api.onrender.com/api/health` → interval **5 minutes** → alert to
   your email → Create.

Every 5 minutes it visits the API, so Render never hits its 15-minute sleep, and each visit
also pings the database, so Atlas never sees the cluster as unused. If the API or database
goes down, you get an email.

## 7. Try it

Open the Vercel address on your phone → log in → **Install app**. Send the address to the
family. On each phone they install it once and log in with their name + the family password.

---

## Staying free

- **Render**: 750 free hours a month per workspace. One always-awake service uses about 744
  (31 × 24), so **keep only this one free web service** in that workspace. A second one
  would run out of hours before the month ends, and both would stop until the 1st.
- **Atlas**: one free cluster per project, 512 MB. This app uses a few MB a year. Atlas
  pauses free clusters that see no activity for a long time; the UptimeRobot ping prevents
  that. Never click *Upgrade*.
- **Vercel**: Hobby is for personal, non-commercial use, which a family's own rent book is.
- **UptimeRobot**: free has 50 monitors and 5-minute checks; you use one.
- Don't add paid add-ons, a paid instance type, or extra services. If a page offers a
  trial, skip it.

No company can promise "free forever": they have changed free plans before. What protects
you is a **backup**, so changing host would only cost an evening.

### Monthly backup (Atlas → your computer)

```powershell
cd C:\project\server
$env:MONGODB_URI="<your Atlas URI>"
$env:TARGET_URI="mongodb://127.0.0.1:27017/rent-manager-backup-2027-01"
npm run copy-to-atlas
Remove-Item Env:MONGODB_URI, Env:TARGET_URI
```

(Same script, the other direction. Use a new name each month: it won't overwrite a backup.)
Atlas is only read.

## Updating later

`git push` to `main`: Render and Vercel rebuild by themselves. Open phones show the
"Update available" card. If you change `VITE_API_URL` in Vercel, *Redeploy*: the address is
baked in at build time.

## If something goes wrong

| What you see | Fix |
|---|---|
| App says it can't reach the server / CORS error in the console | `CLIENT_ORIGIN` on Render must be exactly the Vercel address |
| Login takes ~1 minute the first time | Render was asleep: check the UptimeRobot monitor is on |
| Render log: *Could not connect to MongoDB* | Password in the URI, or Atlas Network Access (step 1.4) |
| Render log: *Invalid environment configuration* | It lists the bad variable (e.g. a name in `APP_ADMINS` that isn't in `APP_USERS`) |
| 404 after refreshing a page | Vercel Root Directory must be `client` (that's where `vercel.json` is) |
| Old address still opens but says *Cannot reach the server* | That's the browser's saved copy of the installed app: clear that site's data (or uninstall it) and use the current address |
| Changed `VITE_API_URL` but nothing changed | Redeploy in Vercel: the address is built into the app |
