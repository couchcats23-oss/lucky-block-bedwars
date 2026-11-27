# Lucky Block Bedwars server

Matchmaking and relay server for the Lucky Block Bedwars browser game. No dependencies, just Node 18+.

- Players pick Solo / Doubles / Trios / Squads and wait in that mode's queue.
- A match starts when the queue is full, or 30 seconds after two players are waiting. Bots fill empty slots.
- The server picks the player with the best reported performance as host. The host's browser runs the match; the server only passes messages between players in the same room. Voice chat audio goes directly between players (WebRTC), this server only carries the connection set-up messages.

## Run it

    node server.js        # listens on $PORT (default 8080), WebSocket at /ws, status at /health
    node test.js          # ~30 checks, no network needed

Environment variables (all optional): `PORT`, `FILL_MS` (default 30000), `MIN_PLAYERS` (default 2), `MAX_CLIENTS` (default 600), `ALLOWED_ORIGINS` (comma-separated; empty allows any page), `RATE`, `BURST`.

## Deploy on Render

Create a Web Service from this repo (or use `render.yaml`): runtime Node, start command `node server.js`, health check path `/health`. On the free plan the service sleeps after about 15 minutes without traffic and takes around a minute to wake; the game polls `/health` to wake it.
