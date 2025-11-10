(() => {
  const wsProtocol = location.protocol === 'https:' ? 'wss' : 'ws';
  const wsUrl = `${wsProtocol}://${location.host}`;
  let ws = null;

  const $ = (sel) => document.querySelector(sel);
  const joinSec = $('#join');
  const gameSec = $('#game');
  const boardEl = $('#board');
  const meEl = $('#me');
  const vsEl = $('#vs');
  const stateEl = $('#state');

  let me = null; // { id, name, symbol }
  let currentRoom = null;
  let currentState = null; // server snapshot

  function initBoard() {
    boardEl.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const cell = document.createElement('div');
      cell.className = 'cell';
      cell.dataset.index = i;
      cell.addEventListener('click', onCellClick);
      boardEl.appendChild(cell);
    }
  }

  function onCellClick(e) {
    const idx = Number(e.currentTarget.dataset.index);
    if (!me || !currentState) return;

    const yourTurn = currentState.status === 'playing' && currentState.turn === me.symbol;
    const cellEmpty = !currentState.board[idx];
    if (!yourTurn || !cellEmpty) return;

    ws.send(JSON.stringify({ type: 'move', payload: { index: idx } }));
  }

  function updateUI() {
    if (!currentState) return;

    // update names
    const opp = currentState.players[me?.symbol === 'X' ? 'O' : 'X'];
    meEl.textContent = me ? `${me.name} (${me.symbol})` : '';
    vsEl.textContent = opp ? `vs ${opp.name} (${opp ? (me && me.symbol === 'X' ? 'O' : 'X') : ''})` : 'waiting for opponent…';

    // update board
    const cells = boardEl.querySelectorAll('.cell');
    cells.forEach((cell, i) => {
      const val = currentState.board[i];
      cell.textContent = val || '';
      cell.classList.toggle('disabled', !!val || currentState.status !== 'playing' || currentState.turn !== me?.symbol);
    });

    // status
    let s = '';
    if (!currentState.players.X || !currentState.players.O) {
      s = 'Waiting for players…';
    } else if (currentState.status === 'playing') {
      s = currentState.turn === me.symbol ? 'Your turn' : "Opponent's turn";
    } else if (currentState.status === 'won') {
      s = currentState.winner === me.symbol ? 'You win!' : 'You lose';
    } else if (currentState.status === 'draw') {
      s = "It's a draw";
    }
    stateEl.textContent = s;
  }

  function connect() {
    ws = new WebSocket(wsUrl);
    ws.addEventListener('open', () => {
      console.log('WS connected');
    });
    ws.addEventListener('message', (ev) => {
      let data;
      try { data = JSON.parse(ev.data); } catch { return; }
      const { type, payload } = data;
      if (type === 'room') {
        me = payload.you;
        currentRoom = payload.roomId;
        joinSec.classList.add('hidden');
        gameSec.classList.remove('hidden');
        initBoard();
      }
      if (type === 'state') {
        currentState = payload;
        updateUI();
      }
      if (type === 'error') {
        alert(payload.message);
      }
    });
    ws.addEventListener('close', () => {
      alert('Disconnected from server');
      location.reload();
    });
  }

  $('#joinBtn').addEventListener('click', () => {
    const name = ($('#name').value || 'Player').trim();
    const roomId = ($('#room').value || 'lobby').trim();
    if (!ws || ws.readyState !== WebSocket.OPEN) connect();
    const sendJoin = () => ws.send(JSON.stringify({ type: 'join', payload: { name, roomId } }));
    if (ws.readyState === WebSocket.OPEN) sendJoin();
    else ws.addEventListener('open', sendJoin, { once: true });
  });

  $('#restartBtn').addEventListener('click', () => {
    if (!ws) return;
    ws.send(JSON.stringify({ type: 'restart' }));
  });

  $('#leaveBtn').addEventListener('click', () => {
    location.reload();
  });

  // Pre-fill room from URL hash or query if present
  const urlParams = new URLSearchParams(location.search);
  const roomParam = urlParams.get('room') || location.hash.replace('#', '');
  if (roomParam) {
    $('#room').value = roomParam;
  }
})();
