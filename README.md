# CHESSMERS

> **Want it online for your friends?** Follow [DEPLOY.md](DEPLOY.md): a step-by-step guide for beginners, no command line needed.

Character chess with a unique capture cutscene for every piece, a local two-player mode and genuine online multiplayer through private, shareable lobby links.

No build step and no runtime dependencies: Node 18+ is all you need.

## Run it

```bash
cd chessmers
npm start            # http://localhost:3000   (set PORT to change)
```

Open the URL, then:

* **PLAY LOCAL** – two players on one screen.
* **PLAY ONLINE → Create Online Lobby** – you become White and get a link like `https://your-host/lobby/k4mfwd5s`. Send it to a friend; whoever opens it joins as Black automatically.

## Tests

```bash
npm test             # engine perft + rules, two-client server test, restart-survival test
```

* `test/perft.mjs` checks move generation against the published perft counts for six standard positions (castling, en passant, promotions, pins). All match.
* `test/engine.mjs` covers checkmate, stalemate, castling rules, en passant expiry, promotion, SAN, threefold repetition, fifty-move rule and insufficient material.
* `test/persist.mjs` plays a game, simulates a server restart (memory wiped) and checks that lobbies, seat tokens, move lists, resignations and rematches all come back, on both storage back-ends.
* `test/online.mjs` runs two real HTTP/SSE clients against the server: lobby creation, join, wrong-colour/illegal/stale/duplicate/simultaneous moves, checkmate, disconnect and reconnect, rematch, resign and path traversal.

## How online play works

* The **server owns the game**. It keeps a `Chess` instance per lobby (the same rules engine the browser uses) and validates every move: seat token, whose turn it is, a move counter (`ply`) that rejects duplicates and stale requests, and full legality. A modified client cannot make an illegal move or move the other colour.
* Transport is `POST` for actions and **Server-Sent Events** for live pushes (`/api/lobbies/:id/events`). SSE is standard real-time push, reconnects by itself and works through most proxies without special configuration.
* Each seat has a secret token, stored in the browser's `localStorage`. Reloading, closing the tab or losing connection and reopening the same link on the same device puts you back in your seat with the full game restored. The opponent sees an "offline / reconnected" indicator.
* Rematch swaps colours once both players agree.

### Deployment

Any host that can run a Node process works (Render, Railway, Fly.io, a VPS, etc.):

* Start command: `node server.js`; it listens on `$PORT` (default 3000).
* Serve it over HTTPS so the copied invite link is `https://…`.
* If you put it behind a reverse proxy, disable response buffering for `/api/lobbies/*/events` (the server already sends `X-Accel-Buffering: no`).
* **Persistence:** lobbies are saved after every change and reloaded on demand, so restarts and redeploys don't lose games. Choose a back-end with environment variables:
  * `UPSTASH_REDIS_REST_URL` + `UPSTASH_REDIS_REST_TOKEN`: Upstash Redis (free tier is plenty).
  * `DATA_DIR=/some/folder`: one JSON file per lobby, for hosts with a persistent disk.
  * neither: memory only (fine for trying it out; the server prints a warning).
  Saved lobbies expire after 14 days of inactivity. `GET /api/health` reports whether persistence is on.
* Run a **single instance**. Games are saved externally, but live connections and presence are per-process.

## Project layout

```
server.js                    static files + lobby API + SSE (authoritative moves)
storage.js                   saving lobbies (files or Upstash Redis)
render.yaml  Dockerfile      hosting config
DEPLOY.md                    beginner deployment guide
public/
  index.html  css/style.css
  js/
    chess.js                 rules engine (shared by browser and server)
    sprites.js               the 12 character designs (SVG) + custom-asset override
    dialogue.js              exact capture lines
    capture.js               Stage toolkit + 12 capture choreographies
    board.js                 GameView: board, input, piece tracking, animation queue
    audio.js settings.js ui.js
    screens/                 menu, game (shared layout), local, online, howto, settings
  assets/custom/manifest.json   drop-in sprite replacements
test/                        perft, engine, online
```

## Replacing or adding sprites

Every character is an SVG function in `public/js/sprites.js`, so assets are easy to swap. To use your own artwork for any piece, put a PNG/WebP/SVG in `public/assets/custom/` and list it in `manifest.json`:

```json
{ "wb": "my-yellow-bishop.png", "bb": "my-plant.png", "wn-melt": "melt-farmer.png" }
```

Keys are `w`/`b` + `p r n b q k`; the white knights also accept `wn-x` and `wn-melt`. Use square, transparent images with the character's feet near the bottom edge. Capture animations work with any sprite.

### About the two reference-image bishops

The White and Black bishops are **original designs inspired by the brief** (a yellow mitred bishop and a potted carnivorous plant), not copies of the two reference images, which show existing copyrighted characters. If you want the exact characters from your references, add them with the manifest above and the game will use them everywhere, including promoted bishops.

## Capture animations and dialogue

| Piece | Line | Animation |
|---|---|---|
| White pawn | – | approaches, raises syringe sword, jabs, victim deflates |
| White rook | JURKE TIME! | pulls out a thumb tack and pokes, victim pops |
| White bishop | 8/10 | spinning dash, victim vanishes in sparkles |
| White knight | FARM 12 | high hop onto the square and stomp |
| White king | CZECHMATE! | oversized bubble, flex, flag-coloured shockwave, victim launched |
| White queen | I WILL KNOCK YOU OUT! | wind-up punch with POW, victim launched |
| Black pawn | – | propeller pops up and spins, pawn lifts off and flies in, gentle landing |
| Black rook | I LOVE CHUZZ MACKEY! | shoulder charge, victim bowled over |
| Black bishop | FEED ME! | rears back, lunges and chomps |
| Black knight | O ALGO! | jingling shake, leaps onto the square |
| Black king | BUTSY BASH! | seated scoot and belly-slam, screen shake |
| Black queen | ZOMBIE MODE! | goo erupts, claw slash, victim melts into a puddle |

Dialogue always appears, even with sound off. The optional audio is synthesised voice-like blips and effects, not voice acting. The white king's bubble reads `CZECHMATE!` (the spec lists both the line with `!` and the bubble text without; the `!` is kept).

## Settings

Sound on/off (master mute), animation speed (off/slow/normal/fast), board orientation for local games (White / Black / follow turn), coordinate labels, legal-move hints, and restart (with confirmation when a game is in progress).
