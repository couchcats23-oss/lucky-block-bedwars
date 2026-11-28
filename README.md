# Lucky Block Bedwars

A single-file 3D Bedwars game with lucky blocks, smart bots, online matchmaking and proximity voice chat. It runs in the browser (Three.js r128), on desktop and phones.

- `docs/index.html` is the game, built with the server address inside. GitHub Pages serves it.
- `server/` is the matchmaking and relay server (Node 18+, no dependencies). Render runs it, see `render.yaml`.
- `game-src/` is the source the game is built from: `node game-src/src/build.js <output.html>`. Set `MP_URL=wss://your-server/ws` to point the build at a server. Tests are in `game-src/test`.

## Playing online

Pick Play online, choose Solo, Doubles, Trios or Squads, and wait in the queue. A match starts when the queue is full, or 30 seconds after two players are waiting. Bots fill empty slots. One player's browser (the best performer) hosts the match, so that tab must stay in focus.

While you wait, you can vote to start now: the match begins as soon as more than half of the people in the queue vote. You can also talk to the others in the queue by voice.

Voice chat is opt-in: open the Voice button, choose Listen only, Push to talk (hold X) or Open mic. A noise filter (on by default) cuts steady background noise. On phones the game goes fullscreen and locks to landscape when you start playing; if the browser won't allow that, a turn-sideways screen shows while the phone is upright. It connects players directly, so players in voice can see each other's IP address.

For a private test, open the game with `?server=ws://localhost:8080/ws` while `node server/server.js` is running.
