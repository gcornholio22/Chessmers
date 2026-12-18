# Putting CHESSMERS on the internet (beginner guide)

**Status: this project is ready to deploy, but it is NOT live yet.** Putting it online needs accounts in your name (GitHub, Upstash, Render), which I can't create for you. The steps below take about 20 minutes and need no command line and no coding.

When you're done you'll have a permanent link like `https://chessmers.onrender.com` that works on any phone or computer. Your own computer does not need to be on.

## What you're setting up

| Piece | What it does | Cost |
|---|---|---|
| **GitHub** | Stores your game's files so Render can read them | Free |
| **Upstash** | A tiny database that remembers online games, so they survive restarts | Free |
| **Render** | Runs the game 24/7 on the internet with HTTPS | Free |

Total: **$0/month** (see "Costs and limits" at the bottom for the catch).

---

## Step 1: Put the files on GitHub (5 minutes)

1. Unzip `Chessmers.zip` on your computer. You'll get a folder called `chessmers`.
2. Go to <https://github.com> and click **Sign up** (or sign in).
3. Click the **+** at the top right → **New repository**.
   * Repository name: `chessmers`
   * Choose **Public** (Render's free plan is simplest with public repos; there are no secrets in the files).
   * Click **Create repository**.
4. On the next page click the link **uploading an existing file**.
5. Open the unzipped `chessmers` folder, select **everything inside it** (the `public` folder, `server.js`, `package.json`, `render.yaml`, …) and **drag it all into the browser window**.
   * Make sure the `public` folder and the `test` folder upload with their files inside. Wait until every file has finished uploading.
6. Scroll down and click **Commit changes**.

✅ Check: your repository page should list `public`, `test`, `server.js`, `storage.js`, `render.yaml`, `Dockerfile` and so on.

## Step 2: Create the free database on Upstash (5 minutes)

1. Go to <https://upstash.com> and sign up (the "Continue with GitHub" button is quickest).
2. Click **Create database** (in the Redis section).
   * Name: `chessmers`
   * Region: pick the one closest to you and your friends (e.g. an EU region for Ireland/UK).
   * Choose the **Free** plan.
   * Click **Create**.
3. On the database page, scroll to the **REST API** section. You need two values:
   * `UPSTASH_REDIS_REST_URL`: it starts with `https://`
   * `UPSTASH_REDIS_REST_TOKEN`: a long string of letters and numbers
   Keep this tab open. You'll copy both in the next step. **Treat the token like a password** (don't post it anywhere).

## Step 3: Deploy on Render (10 minutes)

1. Go to <https://render.com> and sign up with **GitHub**.
2. Click **New +** → **Blueprint**.
3. Connect your GitHub account if asked, then pick the `chessmers` repository and click **Connect**.
4. Render reads `render.yaml` and shows a service called `chessmers` on the **Free** plan. It will ask you for two values:
   * `UPSTASH_REDIS_REST_URL`: paste the URL from Step 2
   * `UPSTASH_REDIS_REST_TOKEN`: paste the token from Step 2
5. Click **Apply** / **Deploy Blueprint**. Wait a few minutes until the status says **Live**.
6. Click the link at the top of the service page. That's your website. 🎉

> If the Blueprint option gives you trouble, use **New + → Web Service** instead. Pick your repo, set **Runtime: Node**, **Build command:** `npm install`, **Start command:** `node server.js`, **Instance type: Free**, then add the two environment variables under **Environment**.

## Step 4: Check that it really works (3 minutes)

1. Open `https://YOUR-SITE.onrender.com/api/health`. You should see something like:
   `{"ok":true,"lobbies":0,"persistent":true,"storage":"Upstash Redis"}`
   * `"persistent":true` means games are being saved. If it says `false` / `memory only`, the two Upstash values are missing or mistyped. Fix them under Render → your service → **Environment**, then **Manual Deploy → Deploy latest commit**.
2. Open the site, click **PLAY ONLINE → Create Online Lobby**, and copy the link.
3. Open that link on your phone (or in a private/incognito window). You should join as Black.
4. Play a few moves and watch them appear on both screens.

## Step 5: Share it

Send friends your main address (`https://YOUR-SITE.onrender.com`). To play online, you create a lobby and send **the lobby link** to one friend.

---

## Costs and limits (please read)

* **Free Render sites go to sleep after 15 minutes without visitors.** The next visitor waits about a minute while it wakes up, and sees a Render loading page. After that it's fast. Games are **not lost** when it sleeps, because they're saved in Upstash and reloaded automatically. Players just reconnect.
* A game where nobody moves for 15+ minutes can trigger this sleep. It recovers by itself.
* Render's free plan includes 750 running hours per month, which is enough for one always-awake service. Bandwidth and build minutes are capped; this game uses very little.
* **Upstash free plan:** 500,000 database commands a month and 250 MB. A game uses a few dozen commands, so this allows thousands of games a month. Saved lobbies are forgotten after 14 days of inactivity.
* **If you want no sleeping:** upgrade the Render service to a paid instance (around $7/month at the time of writing; check Render's pricing page). Everything else stays the same.
* Everything is free **as of December 2026**. Providers change their free plans; check the pricing pages before relying on it.

## Troubleshooting

| Problem | Fix |
|---|---|
| Site says "Not found" or shows a Render error | In Render, open your service → **Logs**. Look for red text and check the Start command is `node server.js`. |
| `/api/health` says `memory only` | The Upstash URL/token are missing or mistyped. Re-paste them in Environment and redeploy. |
| A friend gets "Lobby not found" | The lobby is older than 14 days, or the link was copied incompletely. Create a new lobby. |
| "Lobby is full" | Two players have already joined. Create a new lobby. |
| First load is very slow | The free site was asleep. Wait ~1 minute. |
| You changed a file and want it live | Upload the changed file to GitHub (**Add file → Upload files**); Render redeploys automatically. |

## Other hosts

The included `Dockerfile` runs on Fly.io, Railway, Google Cloud Run and similar. Set the same two Upstash environment variables, or set `DATA_DIR` to a folder on a persistent disk to store games in files instead (disk hosting is a paid feature on most platforms).

## Running it on your own computer (optional)

Install Node.js 18+, open a terminal in the folder and run `npm start`, then visit <http://localhost:3000>. Without Upstash or `DATA_DIR` set, games are kept in memory only.
