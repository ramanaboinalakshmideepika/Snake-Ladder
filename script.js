/**
 * ============================================
 * Snake & Ladder Game - Main Script
 * Modular vanilla JavaScript implementation
 * ============================================
 */

/* ==========================================
   GAME CONFIGURATION
   Customize snake & ladder positions here
   Format: { fromCell: toCell }
   ========================================== */
const GAME_CONFIG = {
  boardSize: 10,
  totalCells: 100,
  winPosition: 100,

  // Snakes — head: tail (player slides DOWN)
  snakes: {
    16: 6,
    47: 26,
    49: 11,
    56: 53,
    62: 19,
    64: 60,
    87: 24,
    93: 73,
    95: 75,
    98: 78
  },

  // Ladders — bottom: top (player climbs UP)
  ladders: {
    1: 38,
    4: 14,
    9: 31,
    21: 42,
    28: 84,
    36: 44,
    51: 67,
    71: 91,
    80: 100
  },

  aiDelay: 1000,
  moveStepDelay: 350,
  diceRollDuration: 800
};

/* ==========================================
   SOUND MANAGER (Web Audio API)
   Generates sounds programmatically — no
   external audio files required
   ========================================== */
const SoundManager = {
  ctx: null,

  init() {
    try {
      this.ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      console.warn('Web Audio API not supported');
    }
  },

  resume() {
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  },

  /** Play a tone with given frequency and duration */
  playTone(freq, duration, type = 'sine', volume = 0.3) {
    if (!this.ctx) return;
    this.resume();
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
    gain.gain.setValueAtTime(volume, this.ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start();
    osc.stop(this.ctx.currentTime + duration);
  },

  diceRoll() {
    if (!this.ctx) return;
    this.resume();
    for (let i = 0; i < 6; i++) {
      setTimeout(() => this.playTone(200 + Math.random() * 400, 0.08, 'square', 0.15), i * 80);
    }
  },

  ladderClimb() {
    const notes = [523, 659, 784, 1047];
    notes.forEach((freq, i) => setTimeout(() => this.playTone(freq, 0.2, 'sine', 0.25), i * 120));
  },

  snakeBite() {
    this.playTone(150, 0.15, 'sawtooth', 0.3);
    setTimeout(() => this.playTone(100, 0.3, 'sawtooth', 0.25), 150);
  },

  win() {
    const melody = [523, 659, 784, 1047, 784, 1047, 1319];
    melody.forEach((freq, i) => setTimeout(() => this.playTone(freq, 0.3, 'sine', 0.3), i * 150));
  },

  move() {
    this.playTone(400, 0.05, 'sine', 0.1);
  }
};

/* ==========================================
   BOARD UTILITIES
   Zigzag cell numbering (1 at bottom-left,
   100 at top-left)
   ========================================== */
const BoardUtils = {
  /** Convert cell number (1-100) to grid row/col (0-indexed, row 0 = top) */
  numToPos(num) {
    const rowFromBottom = Math.floor((num - 1) / GAME_CONFIG.boardSize);
    const row = GAME_CONFIG.boardSize - 1 - rowFromBottom;
    const colInRow = (num - 1) % GAME_CONFIG.boardSize;

    if (rowFromBottom % 2 === 0) {
      return { row, col: colInRow };
    }
    return { row, col: GAME_CONFIG.boardSize - 1 - colInRow };
  },

  /** Convert grid row/col to cell number */
  posToNum(row, col) {
    const rowFromBottom = GAME_CONFIG.boardSize - 1 - row;
    if (rowFromBottom % 2 === 0) {
      return rowFromBottom * GAME_CONFIG.boardSize + col + 1;
    }
    return rowFromBottom * GAME_CONFIG.boardSize + (GAME_CONFIG.boardSize - col);
  },

  /** Get pixel center of a cell within the board element */
  getCellCenter(boardEl, num) {
    const { row, col } = this.numToPos(num);
    const cells = boardEl.querySelectorAll('.cell');
    const index = row * GAME_CONFIG.boardSize + col;
    const cell = cells[index];
    if (!cell) return { x: 0, y: 0 };

    const boardRect = boardEl.getBoundingClientRect();
    const cellRect = cell.getBoundingClientRect();
    return {
      x: cellRect.left - boardRect.left + cellRect.width / 2,
      y: cellRect.top - boardRect.top + cellRect.height / 2
    };
  }
};

/* ==========================================
   CONFETTI EFFECT
   ========================================== */
const Confetti = {
  canvas: null,
  ctx: null,
  particles: [],
  animId: null,

  init() {
    this.canvas = document.getElementById('confetti-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.resize();
    window.addEventListener('resize', () => this.resize());
  },

  resize() {
    this.canvas.width = window.innerWidth;
    this.canvas.height = window.innerHeight;
  },

  launch(duration = 4000) {
    this.particles = [];
    const colors = ['#ffd700', '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7', '#dfe6e9'];
    for (let i = 0; i < 150; i++) {
      this.particles.push({
        x: Math.random() * this.canvas.width,
        y: -20 - Math.random() * 100,
        w: 6 + Math.random() * 8,
        h: 4 + Math.random() * 6,
        color: colors[Math.floor(Math.random() * colors.length)],
        vx: (Math.random() - 0.5) * 4,
        vy: 2 + Math.random() * 4,
        rot: Math.random() * 360,
        rotSpeed: (Math.random() - 0.5) * 10
      });
    }

    const start = performance.now();
    const animate = (now) => {
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.05;
        p.rot += p.rotSpeed;
        this.ctx.save();
        this.ctx.translate(p.x, p.y);
        this.ctx.rotate(p.rot * Math.PI / 180);
        this.ctx.fillStyle = p.color;
        this.ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        this.ctx.restore();
      });
      this.particles = this.particles.filter(p => p.y < this.canvas.height + 20);
      if (now - start < duration && this.particles.length > 0) {
        this.animId = requestAnimationFrame(animate);
      } else {
        this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      }
    };
    if (this.animId) cancelAnimationFrame(this.animId);
    this.animId = requestAnimationFrame(animate);
  }
};

/* ==========================================
   GAME STATE
   ========================================== */
const GameState = {
  mode: null,          // 'single' | 'two' | 'ai'
  players: [],
  currentPlayerIndex: 0,
  positions: [0, 0],
  isRolling: false,
  isPaused: false,
  isGameOver: false,
  scores: { p1: 0, p2: 0 },
  moveHistory: [],
  timerSeconds: 0,
  timerInterval: null,
  diceValue: null
};

/* ==========================================
   DOM REFERENCES
   ========================================== */
const DOM = {};

function cacheDOM() {
  const ids = [
    'loading-screen', 'mode-screen', 'game-screen',
    'board', 'dice', 'dice-value', 'dice-container',
    'btn-roll', 'btn-restart', 'btn-new-game', 'btn-reset-scores',
    'btn-reset-scores-mode', 'btn-back', 'btn-pause', 'btn-resume', 'btn-quit',
    'btn-instructions', 'btn-close-instructions', 'close-instructions',
    'btn-theme-mode', 'btn-theme-game',
    'btn-play-again', 'btn-winner-menu',
    'current-player', 'turn-indicator', 'timer',
    'pos-p1', 'pos-p2', 'p2-label', 'score-p2-label',
    'game-score-p1', 'game-score-p2', 'score-p1', 'score-p2',
    'move-history',
    'instructions-modal', 'pause-modal', 'winner-modal',
    'winner-text', 'winner-subtext'
  ];
  ids.forEach(id => { DOM[id.replace(/-/g, '_').replace(/^btn_/, 'btn_')] = document.getElementById(id); });

  // Map with original id names for clarity
  DOM.loadingScreen = document.getElementById('loading-screen');
  DOM.modeScreen = document.getElementById('mode-screen');
  DOM.gameScreen = document.getElementById('game-screen');
  DOM.board = document.getElementById('board');
  DOM.dice = document.getElementById('dice');
  DOM.diceValue = document.getElementById('dice-value');
  DOM.btnRoll = document.getElementById('btn-roll');
  DOM.btnRestart = document.getElementById('btn-restart');
  DOM.btnNewGame = document.getElementById('btn-new-game');
  DOM.btnResetScores = document.getElementById('btn-reset-scores');
  DOM.btnResetScoresMode = document.getElementById('btn-reset-scores-mode');
  DOM.btnBack = document.getElementById('btn-back');
  DOM.btnPause = document.getElementById('btn-pause');
  DOM.btnResume = document.getElementById('btn-resume');
  DOM.btnQuit = document.getElementById('btn-quit');
  DOM.btnInstructions = document.getElementById('btn-instructions');
  DOM.btnCloseInstructions = document.getElementById('btn-close-instructions');
  DOM.closeInstructions = document.getElementById('close-instructions');
  DOM.btnThemeMode = document.getElementById('btn-theme-mode');
  DOM.btnThemeGame = document.getElementById('btn-theme-game');
  DOM.btnPlayAgain = document.getElementById('btn-play-again');
  DOM.btnWinnerMenu = document.getElementById('btn-winner-menu');
  DOM.currentPlayer = document.getElementById('current-player');
  DOM.turnIndicator = document.getElementById('turn-indicator');
  DOM.timer = document.getElementById('timer');
  DOM.posP1 = document.getElementById('pos-p1');
  DOM.posP2 = document.getElementById('pos-p2');
  DOM.p2Label = document.getElementById('p2-label');
  DOM.scoreP2Label = document.getElementById('score-p2-label');
  DOM.gameScoreP1 = document.getElementById('game-score-p1');
  DOM.gameScoreP2 = document.getElementById('game-score-p2');
  DOM.scoreP1 = document.getElementById('score-p1');
  DOM.scoreP2 = document.getElementById('score-p2');
  DOM.moveHistory = document.getElementById('move-history');
  DOM.instructionsModal = document.getElementById('instructions-modal');
  DOM.pauseModal = document.getElementById('pause-modal');
  DOM.winnerModal = document.getElementById('winner-modal');
  DOM.winnerText = document.getElementById('winner-text');
  DOM.winnerSubtext = document.getElementById('winner-subtext');
}

/* ==========================================
   THEME MANAGER
   ========================================== */
const ThemeManager = {
  current: 'dark',

  init() {
    const saved = localStorage.getItem('snakeLadderTheme');
    if (saved) this.set(saved);
    else this.set('dark');
  },

  toggle() {
    this.set(this.current === 'dark' ? 'light' : 'dark');
  },

  set(theme) {
    this.current = theme;
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('snakeLadderTheme', theme);
    const icon = theme === 'dark' ? '🌙' : '☀️';
    if (DOM.btnThemeMode) DOM.btnThemeMode.textContent = icon;
    if (DOM.btnThemeGame) DOM.btnThemeGame.textContent = icon;
  }
};

/* ==========================================
   SCORE MANAGER
   ========================================== */
const ScoreManager = {
  load() {
    const saved = localStorage.getItem('snakeLadderScores');
    if (saved) {
      GameState.scores = JSON.parse(saved);
    }
    this.updateUI();
  },

  save() {
    localStorage.setItem('snakeLadderScores', JSON.stringify(GameState.scores));
    this.updateUI();
  },

  addWin(playerIndex) {
    if (playerIndex === 0) GameState.scores.p1++;
    else GameState.scores.p2++;
    this.save();
  },

  reset() {
    GameState.scores = { p1: 0, p2: 0 };
    this.save();
  },

  updateUI() {
    const els = [DOM.scoreP1, DOM.scoreP2, DOM.gameScoreP1, DOM.gameScoreP2];
    els.forEach(el => { if (el) {
      if (el.id.includes('p1') || el.id === 'score-p1') el.textContent = GameState.scores.p1;
      else el.textContent = GameState.scores.p2;
    }});
    if (DOM.gameScoreP1) DOM.gameScoreP1.textContent = GameState.scores.p1;
    if (DOM.gameScoreP2) DOM.gameScoreP2.textContent = GameState.scores.p2;
    if (DOM.scoreP1) DOM.scoreP1.textContent = GameState.scores.p1;
    if (DOM.scoreP2) DOM.scoreP2.textContent = GameState.scores.p2;
  }
};

/* ==========================================
   TIMER
   ========================================== */
const Timer = {
  start() {
    this.stop();
    GameState.timerSeconds = 0;
    this.updateDisplay();
    GameState.timerInterval = setInterval(() => {
      if (!GameState.isPaused && !GameState.isGameOver) {
        GameState.timerSeconds++;
        this.updateDisplay();
      }
    }, 1000);
  },

  stop() {
    if (GameState.timerInterval) {
      clearInterval(GameState.timerInterval);
      GameState.timerInterval = null;
    }
  },

  updateDisplay() {
    const mins = String(Math.floor(GameState.timerSeconds / 60)).padStart(2, '0');
    const secs = String(GameState.timerSeconds % 60).padStart(2, '0');
    if (DOM.timer) DOM.timer.textContent = `⏱️ ${mins}:${secs}`;
  }
};

/* ==========================================
   BOARD RENDERER
   ========================================== */
const BoardRenderer = {
  tokens: [],

  render() {
    const board = DOM.board;
    board.innerHTML = '';

    // Create cells in grid order (row 0 = top)
    for (let row = 0; row < GAME_CONFIG.boardSize; row++) {
      for (let col = 0; col < GAME_CONFIG.boardSize; col++) {
        const num = BoardUtils.posToNum(row, col);
        const cell = document.createElement('div');
        cell.className = 'cell';
        cell.dataset.num = num;

        const numSpan = document.createElement('span');
        numSpan.className = 'cell-number';
        numSpan.textContent = num;
        cell.appendChild(numSpan);

        // Mark snake heads and ladder bottoms
        if (GAME_CONFIG.snakes[num]) {
          const icon = document.createElement('span');
          icon.className = 'cell-icon';
          icon.textContent = '🐍';
          icon.title = `Snake to ${GAME_CONFIG.snakes[num]}`;
          cell.appendChild(icon);
        }
        if (GAME_CONFIG.ladders[num]) {
          const icon = document.createElement('span');
          icon.className = 'cell-icon';
          icon.textContent = '🪜';
          icon.title = `Ladder to ${GAME_CONFIG.ladders[num]}`;
          cell.appendChild(icon);
        }

        board.appendChild(cell);
      }
    }

    this.drawOverlay();
    this.createTokens();
  },

  /** Draw SVG snakes and ladders overlay */
  drawOverlay() {
    const board = DOM.board;
    let svg = board.querySelector('.board-overlay');
    if (svg) svg.remove();

    svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add('board-overlay');
    svg.setAttribute('viewBox', `0 0 ${board.clientWidth} ${board.clientHeight}`);
    svg.setAttribute('width', '100%');
    svg.setAttribute('height', '100%');

    // Draw ladders
    Object.entries(GAME_CONFIG.ladders).forEach(([from, to]) => {
      const p1 = BoardUtils.getCellCenter(board, +from);
      const p2 = BoardUtils.getCellCenter(board, +to);
      this.drawLadder(svg, p1, p2);
    });

    // Draw snakes
    Object.entries(GAME_CONFIG.snakes).forEach(([from, to]) => {
      const p1 = BoardUtils.getCellCenter(board, +from);
      const p2 = BoardUtils.getCellCenter(board, +to);
      this.drawSnake(svg, p1, p2);
    });

    board.appendChild(svg);
  },

  drawLadder(svg, p1, p2) {
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const len = Math.sqrt(dx * dx + dy * dy);
    const px = -dy / len * 8;
    const py = dx / len * 8;
    const rungs = Math.max(3, Math.floor(len / 25));

    // Rails
    ['', ''].forEach((_, i) => {
      const offset = i === 0 ? 1 : -1;
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      line.setAttribute('x1', p1.x + px * offset);
      line.setAttribute('y1', p1.y + py * offset);
      line.setAttribute('x2', p2.x + px * offset);
      line.setAttribute('y2', p2.y + py * offset);
      line.classList.add('ladder-path');
      svg.appendChild(line);
    });

    // Rungs
    for (let i = 1; i < rungs; i++) {
      const t = i / rungs;
      const cx = p1.x + dx * t;
      const cy = p1.y + dy * t;
      const rung = document.createElementNS('http://www.w3.org/2000/svg', 'line');
      rung.setAttribute('x1', cx + px);
      rung.setAttribute('y1', cy + py);
      rung.setAttribute('x2', cx - px);
      rung.setAttribute('y2', cy - py);
      rung.classList.add('ladder-path');
      svg.appendChild(rung);
    }
  },

  drawSnake(svg, p1, p2) {
    const mx = (p1.x + p2.x) / 2 + (Math.random() - 0.5) * 40;
    const my = (p1.y + p2.y) / 2;
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', `M ${p1.x} ${p1.y} Q ${mx} ${my} ${p2.x} ${p2.y}`);
    path.classList.add('snake-path');
    svg.appendChild(path);
  },

  createTokens() {
    this.tokens.forEach(t => t.remove());
    this.tokens = [];

    const playerCount = GameState.mode === 'single' ? 1 : 2;
    for (let i = 0; i < playerCount; i++) {
      const token = document.createElement('div');
      token.className = `token token-p${i + 1}`;
      token.textContent = i + 1;
      token.id = `token-p${i + 1}`;
      DOM.board.appendChild(token);
      this.tokens.push(token);
    }

    this.updateTokenPositions();
  },

  updateTokenPositions() {
    GameState.positions.forEach((pos, i) => {
      if (!this.tokens[i]) return;
      const token = this.tokens[i];
      if (pos === 0) {
        // Off-board starting position
        token.style.left = `${-30 + i * 20}px`;
        token.style.top = `${DOM.board.clientHeight + 5}px`;
      } else {
        const center = BoardUtils.getCellCenter(DOM.board, pos);
        const offset = i === 0 ? -8 : 8;
        token.style.left = `${center.x + offset - token.offsetWidth / 2}px`;
        token.style.top = `${center.y - token.offsetHeight / 2}px`;
      }
    });
  },

  highlightCell(num) {
    const { row, col } = BoardUtils.numToPos(num);
    const index = row * GAME_CONFIG.boardSize + col;
    const cell = DOM.board.querySelectorAll('.cell')[index];
    if (cell) {
      cell.classList.add('cell-highlight');
      setTimeout(() => cell.classList.remove('cell-highlight'), 600);
    }
  }
};

/* ==========================================
   DICE CONTROLLER
   ========================================== */
const DiceController = {
  roll() {
    return Math.floor(Math.random() * 6) + 1;
  },

  async animateRoll() {
    return new Promise(resolve => {
      DOM.dice.classList.add('rolling');
      SoundManager.diceRoll();
      const face = DOM.dice.querySelector('.dice-face');

      let ticks = 0;
      const interval = setInterval(() => {
        face.textContent = Math.floor(Math.random() * 6) + 1;
        ticks++;
      }, 80);

      setTimeout(() => {
        clearInterval(interval);
        DOM.dice.classList.remove('rolling');
        const value = this.roll();
        face.textContent = value;
        if (DOM.diceValue) DOM.diceValue.textContent = value;
        GameState.diceValue = value;
        resolve(value);
      }, GAME_CONFIG.diceRollDuration);
    });
  }
};

/* ==========================================
   MOVE HISTORY
   ========================================== */
const MoveHistory = {
  add(entry) {
    GameState.moveHistory.unshift(entry);
    this.render();
  },

  clear() {
    GameState.moveHistory = [];
    this.render();
  },

  render() {
    if (!DOM.moveHistory) return;
    DOM.moveHistory.innerHTML = GameState.moveHistory.map(entry => {
      let cls = '';
      if (entry.type === 'snake') cls = 'snake-move';
      else if (entry.type === 'ladder') cls = 'ladder-move';
      else if (entry.type === 'win') cls = 'win-move';
      return `<li class="${cls}">${entry.text}</li>`;
    }).join('');
  }
};

/* ==========================================
   UI UPDATER
   ========================================== */
const UI = {
  getPlayerName(index) {
    if (index === 0) return 'Player 1';
    if (GameState.mode === 'ai') return 'Computer';
    return 'Player 2';
  },

  updateInfo() {
    const idx = GameState.currentPlayerIndex;
    const name = this.getPlayerName(idx);
    if (DOM.currentPlayer) DOM.currentPlayer.textContent = name;
    if (DOM.turnIndicator) DOM.turnIndicator.textContent = `${name}'s Turn`;
    if (DOM.posP1) DOM.posP1.textContent = GameState.positions[0];
    if (DOM.posP2) DOM.posP2.textContent = GameState.positions[1];

    const p2Name = GameState.mode === 'ai' ? 'Computer' : 'Player 2';
    if (DOM.p2Label) DOM.p2Label.textContent = p2Name;
    if (DOM.scoreP2Label) DOM.scoreP2Label.textContent = `${p2Name} Wins`;

    ScoreManager.updateUI();
  },

  setRollButtonEnabled(enabled) {
    if (DOM.btnRoll) DOM.btnRoll.disabled = !enabled;
  },

  showScreen(screen) {
    DOM.loadingScreen.classList.add('hidden');
    DOM.modeScreen.classList.add('hidden');
    DOM.gameScreen.classList.add('hidden');
    if (screen === 'loading') DOM.loadingScreen.classList.remove('hidden');
    else if (screen === 'mode') DOM.modeScreen.classList.remove('hidden');
    else if (screen === 'game') DOM.gameScreen.classList.remove('hidden');
  },

  showWinner(playerIndex) {
    const name = this.getPlayerName(playerIndex);
    DOM.winnerText.textContent = `${name} Wins! 🎉`;
    DOM.winnerSubtext.textContent = `Reached cell 100 in ${Math.floor(GameState.timerSeconds / 60)}m ${GameState.timerSeconds % 60}s`;
    DOM.winnerModal.classList.remove('hidden');
    Confetti.launch();
    SoundManager.win();
  }
};

/* ==========================================
   GAME ENGINE — Core gameplay logic
   ========================================== */
const GameEngine = {
  /** Animate token moving step-by-step from startPos to endPos */
  async animateMove(playerIndex, fromPos, toPos, animClass = 'moving') {
    const token = BoardRenderer.tokens[playerIndex];
    if (!token || fromPos === toPos) return;

    token.classList.add(animClass);
    const step = fromPos < toPos ? 1 : -1;

    for (let pos = fromPos + step; step > 0 ? pos <= toPos : pos >= toPos; pos += step) {
      if (GameState.isPaused) await this.waitUntilResumed();
      const center = BoardUtils.getCellCenter(DOM.board, pos);
      const offset = playerIndex === 0 ? -8 : 8;
      token.style.left = `${center.x + offset - token.offsetWidth / 2}px`;
      token.style.top = `${center.y - token.offsetHeight / 2}px`;
      BoardRenderer.highlightCell(pos);
      SoundManager.move();
      await this.delay(GAME_CONFIG.moveStepDelay);
    }

    token.classList.remove(animClass);
    token.classList.add('token-bounce');
    setTimeout(() => token.classList.remove('token-bounce'), 500);
  },

  /** Check snake or ladder at position; returns final position */
  checkSnakeOrLadder(pos) {
    if (GAME_CONFIG.snakes[pos]) return { type: 'snake', from: pos, to: GAME_CONFIG.snakes[pos] };
    if (GAME_CONFIG.ladders[pos]) return { type: 'ladder', from: pos, to: GAME_CONFIG.ladders[pos] };
    return null;
  },

  /** Execute a full turn for the current player */
  async executeTurn() {
    if (GameState.isRolling || GameState.isGameOver || GameState.isPaused) return;

    GameState.isRolling = true;
    UI.setRollButtonEnabled(false);

    const playerIndex = GameState.currentPlayerIndex;
    const playerName = UI.getPlayerName(playerIndex);
    const currentPos = GameState.positions[playerIndex];

    // Roll dice
    const dice = await DiceController.animateRoll();

    // Calculate new position — must land exactly on 100
    let newPos = currentPos + dice;
    if (newPos > GAME_CONFIG.winPosition) {
      MoveHistory.add({
        text: `${playerName}: Rolled ${dice} — overshot! Stays at ${currentPos}`,
        type: 'normal'
      });
      GameState.isRolling = false;
      this.endTurn();
      return;
    }

    // Animate movement along the board
    if (currentPos === 0) {
      await this.animateMove(playerIndex, 0, newPos);
    } else if (newPos !== currentPos) {
      await this.animateMove(playerIndex, currentPos, newPos);
    }

    GameState.positions[playerIndex] = newPos;
    UI.updateInfo();

    // Check snake or ladder
    const special = this.checkSnakeOrLadder(newPos);
    if (special) {
      await this.delay(400);
      if (special.type === 'snake') {
        SoundManager.snakeBite();
        await this.animateMove(playerIndex, special.from, special.to, 'snake-slide');
        MoveHistory.add({
          text: `${playerName}: 🐍 Snake! ${special.from} → ${special.to}`,
          type: 'snake'
        });
      } else {
        SoundManager.ladderClimb();
        await this.animateMove(playerIndex, special.from, special.to, 'ladder-climb');
        MoveHistory.add({
          text: `${playerName}: 🪜 Ladder! ${special.from} → ${special.to}`,
          type: 'ladder'
        });
      }
      GameState.positions[playerIndex] = special.to;
      newPos = special.to;
      UI.updateInfo();
    } else {
      MoveHistory.add({
        text: `${playerName}: Rolled ${dice}, moved to ${newPos}`,
        type: 'normal'
      });
    }

    // Check win
    if (newPos === GAME_CONFIG.winPosition) {
      GameState.isGameOver = true;
      MoveHistory.add({ text: `🏆 ${playerName} WINS!`, type: 'win' });
      ScoreManager.addWin(playerIndex);
      Timer.stop();
      UI.showWinner(playerIndex);
      GameState.isRolling = false;
      return;
    }

    GameState.isRolling = false;
    this.endTurn();
  },

  endTurn() {
    if (GameState.isGameOver) return;

    // Advance to next player (skip in single player mode)
    if (GameState.mode !== 'single') {
      GameState.currentPlayerIndex = (GameState.currentPlayerIndex + 1) % 2;
    }
    UI.updateInfo();
    UI.setRollButtonEnabled(true);

    // AI turn
    if (GameState.mode === 'ai' && GameState.currentPlayerIndex === 1 && !GameState.isGameOver) {
      UI.setRollButtonEnabled(false);
      setTimeout(() => this.executeTurn(), GAME_CONFIG.aiDelay);
    }
  },

  waitUntilResumed() {
    return new Promise(resolve => {
      const check = setInterval(() => {
        if (!GameState.isPaused) {
          clearInterval(check);
          resolve();
        }
      }, 200);
    });
  },

  delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
};

/* ==========================================
   GAME CONTROLLER — High-level game flow
   ========================================== */
const GameController = {
  init() {
    cacheDOM();
    SoundManager.init();
    ThemeManager.init();
    Confetti.init();
    ScoreManager.load();
    this.bindEvents();
    this.showLoading();
  },

  showLoading() {
    UI.showScreen('loading');
    setTimeout(() => {
      UI.showScreen('mode');
    }, 1800);
  },

  startGame(mode) {
    GameState.mode = mode;
    GameState.positions = [0, 0];
    GameState.currentPlayerIndex = 0;
    GameState.isRolling = false;
    GameState.isPaused = false;
    GameState.isGameOver = false;
    GameState.diceValue = null;

    MoveHistory.clear();
    if (DOM.diceValue) DOM.diceValue.textContent = '—';
    if (DOM.dice) DOM.dice.querySelector('.dice-face').textContent = '?';

    UI.showScreen('game');
    BoardRenderer.render();

    // Redraw overlay after layout
    requestAnimationFrame(() => {
      BoardRenderer.drawOverlay();
      BoardRenderer.updateTokenPositions();
    });

    UI.updateInfo();
    UI.setRollButtonEnabled(true);
    Timer.start();

    // Hide P2 token in single player
    if (mode === 'single' && BoardRenderer.tokens[1]) {
      BoardRenderer.tokens[1].style.display = 'none';
    }
  },

  restartGame() {
    this.startGame(GameState.mode);
  },

  pauseGame() {
    GameState.isPaused = true;
    DOM.pauseModal.classList.remove('hidden');
  },

  resumeGame() {
    GameState.isPaused = false;
    DOM.pauseModal.classList.add('hidden');
  },

  quitToMenu() {
    Timer.stop();
    GameState.isPaused = false;
    DOM.pauseModal.classList.add('hidden');
    DOM.winnerModal.classList.add('hidden');
    UI.showScreen('mode');
  },

  bindEvents() {
    // Mode selection
    document.querySelectorAll('.mode-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        SoundManager.resume();
        this.startGame(btn.dataset.mode);
      });
    });

    // Game controls
    DOM.btnRoll?.addEventListener('click', () => {
      SoundManager.resume();
      GameEngine.executeTurn();
    });

    DOM.btnRestart?.addEventListener('click', () => this.restartGame());
    DOM.btnNewGame?.addEventListener('click', () => this.quitToMenu());
    DOM.btnResetScores?.addEventListener('click', () => ScoreManager.reset());
    DOM.btnResetScoresMode?.addEventListener('click', () => ScoreManager.reset());

    DOM.btnBack?.addEventListener('click', () => this.quitToMenu());
    DOM.btnPause?.addEventListener('click', () => this.pauseGame());
    DOM.btnResume?.addEventListener('click', () => this.resumeGame());
    DOM.btnQuit?.addEventListener('click', () => this.quitToMenu());

    DOM.btnPlayAgain?.addEventListener('click', () => {
      DOM.winnerModal.classList.add('hidden');
      this.restartGame();
    });
    DOM.btnWinnerMenu?.addEventListener('click', () => {
      DOM.winnerModal.classList.add('hidden');
      this.quitToMenu();
    });

    // Instructions
    DOM.btnInstructions?.addEventListener('click', () => DOM.instructionsModal.classList.remove('hidden'));
    DOM.btnCloseInstructions?.addEventListener('click', () => DOM.instructionsModal.classList.add('hidden'));
    DOM.closeInstructions?.addEventListener('click', () => DOM.instructionsModal.classList.add('hidden'));

    // Theme
    DOM.btnThemeMode?.addEventListener('click', () => ThemeManager.toggle());
    DOM.btnThemeGame?.addEventListener('click', () => ThemeManager.toggle());

    // Redraw board overlay on resize
    let resizeTimer;
    window.addEventListener('resize', () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        if (!DOM.gameScreen.classList.contains('hidden')) {
          BoardRenderer.drawOverlay();
          BoardRenderer.updateTokenPositions();
        }
      }, 250);
    });

    // Keyboard shortcut — Space to roll
    document.addEventListener('keydown', (e) => {
      if (e.code === 'Space' && !DOM.gameScreen.classList.contains('hidden') && !GameState.isPaused) {
        e.preventDefault();
        if (!DOM.btnRoll.disabled) GameEngine.executeTurn();
      }
    });
  }
};

/* ==========================================
   BOOT
   ========================================== */
document.addEventListener('DOMContentLoaded', () => {
  GameController.init();
});
