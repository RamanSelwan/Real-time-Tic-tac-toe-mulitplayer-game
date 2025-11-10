# Real-time Tic-Tac-Toe (Node.js + WebSocket)

A minimal multiplayer Tic-Tac-Toe game built with Node.js, Express, and the `ws` WebSocket library.

- Players join the same room ID to play together
- Realtime board updates without page refresh
- Simple, dependency-light browser client

## Run locally (Windows PowerShell)

```powershell
# From the repo root or this folder
cd "e:\SoluLab\tic-tac-toe-ws"

# Install deps
npm install

# Start the server
npm run start
# or auto-reload during development
npm run dev
```

Open your browser at http://localhost:3000. Share the same Room ID with a friend and start playing.

## Project structure

- `src/server.js` – Express HTTP server + WebSocket server, room management
- `src/game.js` – Game model: board, turns, win/draw logic
- `public/` – Static front-end (HTML/CSS/JS)

## Messages (WS protocol)

All messages are JSON: `{ type: string, payload?: object }`.

- Client -> Server
  - `join` `{ name: string, roomId: string }`
  - `move` `{ index: 0..8 }`
  - `restart` `{}` (when both players are present)

- Server -> Client
  - `room` `{ roomId, you: { id, name, symbol } }`
  - `state` – Full game snapshot: `{ roomId, board, turn, status, winner, lastMove, players }`
  - `error` `{ message }`

## Notes

- Rooms are kept in-memory and cleared when empty.
- If a player disconnects, the game resets to `waiting` with an empty board.
- This is intentionally simple; for production, add persistence, auth, and reconnection logic.
