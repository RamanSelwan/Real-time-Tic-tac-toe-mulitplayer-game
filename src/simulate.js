// Simple simulation: connect two clients, join same room, play a quick game
const WebSocket = require('ws');

const url = `ws://localhost:${process.env.PORT || 3001}`;

function connect(name, room) {
  return new Promise((resolve) => {
    const ws = new WebSocket(url);
    ws.on('open', () => ws.send(JSON.stringify({ type: 'join', payload: { name, roomId: room } })));
    ws.on('message', (data) => {
      const msg = JSON.parse(data);
      if (msg.type === 'room') {
        resolve(ws);
      }
    });
  });
}

(async () => {
  const room = 'sim';
  const a = await connect('Alice', room);
  const b = await connect('Bob', room);

  const waitState = (ws) => new Promise((r) => ws.once('message', (d) => r(JSON.parse(d))));

  // Wait for first state after Bob joins
  await waitState(a);
  await waitState(b);

  // Alice is X and should move first
  a.send(JSON.stringify({ type: 'move', payload: { index: 0 } }));
  await waitState(a); await waitState(b);

  b.send(JSON.stringify({ type: 'move', payload: { index: 4 } }));
  await waitState(a); await waitState(b);

  a.send(JSON.stringify({ type: 'move', payload: { index: 1 } }));
  await waitState(a); await waitState(b);

  b.send(JSON.stringify({ type: 'move', payload: { index: 5 } }));
  await waitState(a); await waitState(b);

  a.send(JSON.stringify({ type: 'move', payload: { index: 2 } })); // X wins on top row
  const sa = await waitState(a);
  const sb = await waitState(b);
  console.log('Final status:', sa.payload.status, 'winner:', sa.payload.winner);

  a.close(); b.close();
})();
