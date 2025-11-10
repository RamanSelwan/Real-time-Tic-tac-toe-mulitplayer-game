class Game {
  constructor(roomId) {
    this.roomId = roomId;
    this.reset();
  }

  reset() {
    this.board = Array(9).fill(null); // values: 'X' | 'O' | null
    this.turn = 'X';
    this.status = 'waiting'; // 'waiting' | 'playing' | 'won' | 'draw'
    this.winner = null; // 'X' | 'O' | null
    this.players = {
      X: null, // { id, name }
      O: null,
    };
    this.lastMove = null; // { index, symbol } | null
  }

  get isFull() {
    return Boolean(this.players.X && this.players.O);
  }

  addPlayer(player) {
    // player: { id, name }
    if (!this.players.X) {
      this.players.X = { ...player };
      this.status = 'waiting';
      return 'X';
    }
    if (!this.players.O) {
      this.players.O = { ...player };
      this.status = 'playing';
      return 'O';
    }
    return null; // full
  }

  removePlayerById(id) {
    let wasPlaying = this.status === 'playing';
    if (this.players.X?.id === id) this.players.X = null;
    if (this.players.O?.id === id) this.players.O = null;

    // If someone leaves, reset the board and set waiting
    this.board = Array(9).fill(null);
    this.turn = 'X';
    this.winner = null;
    this.lastMove = null;
    this.status = (this.players.X || this.players.O) ? 'waiting' : 'waiting';

    return wasPlaying;
  }

  makeMove(symbol, index) {
    if (this.status !== 'playing') {
      return { ok: false, reason: 'Game is not active' };
    }
    if (symbol !== this.turn) {
      return { ok: false, reason: "Not your turn" };
    }
    if (index < 0 || index > 8) {
      return { ok: false, reason: 'Invalid cell' };
    }
    if (this.board[index] !== null) {
      return { ok: false, reason: 'Cell already taken' };
    }

    this.board[index] = symbol;
    this.lastMove = { index, symbol };

    // Check win/draw
    const win = this.checkWinner();
    if (win) {
      this.status = 'won';
      this.winner = symbol;
      return { ok: true };
    }
    if (this.board.every((c) => c !== null)) {
      this.status = 'draw';
      return { ok: true };
    }

    // Switch turn
    this.turn = this.turn === 'X' ? 'O' : 'X';
    return { ok: true };
  }

  checkWinner() {
    const b = this.board;
    const lines = [
      [0, 1, 2],
      [3, 4, 5],
      [6, 7, 8],
      [0, 3, 6],
      [1, 4, 7],
      [2, 5, 8],
      [0, 4, 8],
      [2, 4, 6],
    ];
    for (const [a, c, d] of lines) {
      if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
    }
    return null;
  }

  snapshot() {
    return {
      roomId: this.roomId,
      board: this.board,
      turn: this.turn,
      status: this.status,
      winner: this.winner,
      lastMove: this.lastMove,
      players: {
        X: this.players.X ? { id: this.players.X.id, name: this.players.X.name } : null,
        O: this.players.O ? { id: this.players.O.id, name: this.players.O.name } : null,
      },
    };
  }
}

module.exports = { Game };