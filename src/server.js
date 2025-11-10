const path = require('path');
const express = require('express');
const http = require('http');
const { WebSocketServer } = require('ws');
const { v4: uuidv4 } = require('uuid');
const { Game } = require('./game');

const app = express();
const server = http.createServer(app);
const wss = new WebSocketServer({ server });

// Serve static client
app.use(express.static(path.join(__dirname, '..', 'public')));

// In-memory rooms
const rooms = new Map(); // roomId -> { game: Game, clients: Map<ws, { id, name, symbol, roomId }> }

function getOrCreateRoom(roomId) {
  if (!rooms.has(roomId)) {
    rooms.set(roomId, { game: new Game(roomId), clients: new Map() });
  }
  return rooms.get(roomId);
}

function broadcastRoom(roomId, messageObj) {
  const room = rooms.get(roomId);
  if (!room) return;
  const data = JSON.stringify(messageObj);
  for (const ws of room.clients.keys()) {
    if (ws.readyState === ws.OPEN) {
      ws.send(data);
    }
  }
}

function send(ws, obj) {
  try {
    ws.send(JSON.stringify(obj));
  } catch (e) {
    // ignore
  }
}

function removeClient(ws) {
  for (const [roomId, room] of rooms.entries()) {
    if (room.clients.has(ws)) {
      const meta = room.clients.get(ws);
      room.clients.delete(ws);
      if (meta?.symbol) room.game.removePlayerById(meta.id);

      // notify remaining players
      broadcastRoom(roomId, {
        type: 'state',
        payload: room.game.snapshot(),
      });

      // Cleanup empty room
      if (room.clients.size === 0) {
        rooms.delete(roomId);
      }
      break;
    }
  }
}

wss.on('connection', (ws) => {
  ws.id = uuidv4();

  ws.on('message', (msg) => {
    let data;
    try {
      data = JSON.parse(msg);
    } catch (e) {
      return send(ws, { type: 'error', payload: { message: 'Invalid JSON' } });
    }
    const { type, payload } = data || {};

    if (type === 'join') {
      const name = (payload?.name || '').toString().trim().slice(0, 24) || 'Player';
      const roomId = (payload?.roomId || '').toString().trim().slice(0, 24) || 'lobby';
      const room = getOrCreateRoom(roomId);

      if (room.clients.has(ws)) {
        return send(ws, { type: 'error', payload: { message: 'Already joined' } });
      }

      const symbol = room.game.addPlayer({ id: ws.id, name });
      if (!symbol) {
        return send(ws, { type: 'error', payload: { message: 'Room is full' } });
      }

      room.clients.set(ws, { id: ws.id, name, symbol, roomId });

      // ack join
      send(ws, { type: 'room', payload: { roomId, you: { id: ws.id, name, symbol } } });

      // broadcast new state
      broadcastRoom(roomId, { type: 'state', payload: room.game.snapshot() });
      return;
    }

    if (type === 'move') {
      const meta = findClient(ws);
      if (!meta) return send(ws, { type: 'error', payload: { message: 'Join a room first' } });
      const room = rooms.get(meta.roomId);
      if (!room) return send(ws, { type: 'error', payload: { message: 'Room not found' } });

      const index = Number(payload?.index);
      const res = room.game.makeMove(meta.symbol, index);
      if (!res.ok) return send(ws, { type: 'error', payload: { message: res.reason } });

      broadcastRoom(meta.roomId, { type: 'state', payload: room.game.snapshot() });
      return;
    }

    if (type === 'restart') {
      const meta = findClient(ws);
      if (!meta) return send(ws, { type: 'error', payload: { message: 'Join a room first' } });
      const room = rooms.get(meta.roomId);
      if (!room) return send(ws, { type: 'error', payload: { message: 'Room not found' } });

      // Only restart when room has both players
      if (!room.game.isFull) return send(ws, { type: 'error', payload: { message: 'Need two players to restart' } });
      room.game.board = Array(9).fill(null);
      room.game.turn = 'X';
      room.game.status = 'playing';
      room.game.winner = null;
      room.game.lastMove = null;
      broadcastRoom(meta.roomId, { type: 'state', payload: room.game.snapshot() });
      return;
    }

    send(ws, { type: 'error', payload: { message: 'Unknown message type' } });
  });

  ws.on('close', () => removeClient(ws));
  ws.on('error', () => removeClient(ws));
});

function findClient(ws) {
  for (const [roomId, room] of rooms.entries()) {
    const meta = room.clients.get(ws);
    if (meta) return meta;
  }
  return null;
}

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Tic-Tac-Toe server running at http://localhost:${PORT}`);
});
