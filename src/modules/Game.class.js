/* eslint-disable no-new-wrappers */
'use strict';

/**
 * This class represents the game.
 * Now it has a basic structure, that is needed for testing.
 * Feel free to add more props and methods if needed.
 */

// const LOSE_STATE = [
//   [0, 16, 0, 0],
//   [16, 64, 16, 256],
//   [4, 0, 8, 2],
//   [2, 8, 2, 4],
// ];

class Game {
  // #region Constants & Static Helpers
  static STATUSES = {
    idle: 'idle',
    playing: 'playing',
    win: 'win',
    lose: 'lose',
  };

  static DIRECTIONS = {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
  };

  static coordKey(row, col) {
    return `${row}-${col}`;
  }
  // #endregion

  // #region State & Config
  size = 4;
  startBlockCount = 2;
  winValue = 2048;

  status = Game.STATUSES.idle;
  score = 0;
  board = [];
  hasMoved = false;

  newBlocksKeys = [];
  mergedBlocksKeys = [];

  gameUI = {
    gameField: null,
    startButton: null,
    gameScore: null,
    messageLose: null,
    messageWin: null,
    messageStart: null,
  };
  /**
   * Creates a new game instance.
   *
   * @param {number[][]} initialState
   * The initial state of the board.
   * @default
   * [[0, 0, 0, 0],
   *  [0, 0, 0, 0],
   *  [0, 0, 0, 0],
   *  [0, 0, 0, 0]]
   *
   * If passed, the board will be initialized with the provided
   * initial state.
   */
  constructor(initialState = null, gameUI = {}) {
    if (initialState) {
      this.board = this.cloneBoard(initialState);
    } else {
      this.board = this.createEmptyBoard();
    }

    this.gameUI = { ...this.gameUI, ...gameUI };
    this.initUIEvents();
  }

  // #endregion

  // #region Public API (Tests & Controls)
  moveLeft() {
    this.move(Game.DIRECTIONS.left);
  }

  moveRight() {
    this.move(Game.DIRECTIONS.right);
  }

  moveUp() {
    this.move(Game.DIRECTIONS.up);
  }

  moveDown() {
    this.move(Game.DIRECTIONS.down);
  }

  /**
   * @returns {number}
   */
  getScore() {
    return this.score;
  }

  /**
   * @returns {number[][]}
   */
  getState() {
    return this.cloneBoard(this.board);
  }

  /**
   * Returns the current game status.
   *
   * @returns {string} One of: 'idle', 'playing', 'win', 'lose'
   *
   * `idle` - the game has not started yet (the initial state);
   * `playing` - the game is in progress;
   * `win` - the game is won;
   * `lose` - the game is lost
   */
  getStatus() {
    return this.status;
  }

  /**
   * Starts the game.
   */
  start() {
    this.status = Game.STATUSES.playing;
    this.hideMessages();
    this.addInitialBlocks();
    this.render();
  }

  /**
   * Resets the game.
   */
  restart() {
    this.score = 0;
    this.status = Game.STATUSES.playing;
    this.newBlocksKeys = [];
    this.mergedBlocksKeys = [];
    this.board = this.createEmptyBoard();
    this.hideMessages();
    this.addInitialBlocks();
    this.render();
  }

  // #endregion

  // #region Game Mechanics

  // #region Move pipeline
  move(direction) {
    const { playing, win, lose } = Game.STATUSES;

    if (this.status !== playing && this.status !== win) {
      return;
    }

    this.onFirstMove();

    const prevState = JSON.stringify(this.board);

    this.mergedBlocksKeys = [];

    this.slideBoard(direction);

    if (JSON.stringify(this.board) === prevState) {
      return;
    }

    this.newBlocksKeys = [];
    this.addBlock();

    if (!this.hasNextMove() && this.status === playing) {
      this.setGameStatus(lose);
    }

    this.render();
  }

  onFirstMove() {
    if (this.hasMoved) {
      return;
    }

    this.hasMoved = true;
    this.showRestartButton();
  }

  slideBoard(direction) {
    const { board: state, mergedBlocksKeys, slideBlocksLeft } = this;

    for (let rowIndex = 0; rowIndex < this.size; rowIndex++) {
      const coords = Array.from({ length: this.size }, (_, colIndex) =>
        this.getCoordAt(direction, rowIndex, colIndex),
      );
      const { newRow, rowMergedBlocks, scoreGain, maxNewBlockValue } =
        slideBlocksLeft(coords.map(([row, col]) => this.board[row][col]));

      if (maxNewBlockValue === this.winValue) {
        this.setGameStatus(Game.STATUSES.win);
      }

      this.score += scoreGain;

      newRow.forEach((value, colIndex) => {
        const [row, col] = coords[colIndex];

        state[row][col] = value;
      });

      rowMergedBlocks.forEach((colIndex) => {
        const [row, col] = coords[colIndex];

        mergedBlocksKeys.push(Game.coordKey(row, col));
      });
    }
  }

  slideBlocksLeft(row) {
    const size = row.length;
    const rowMergedBlocks = [];
    let scoreGain = 0;
    let maxMergedValue = 0;
    let newRow = row.filter(Boolean);

    for (let i = 0; i < newRow.length; i++) {
      if (newRow[i] === newRow[i + 1]) {
        newRow[i] *= 2;
        scoreGain += newRow[i];
        maxMergedValue = Math.max(maxMergedValue, newRow[i]);
        newRow.splice(i + 1, 1);
        rowMergedBlocks.push(i);
      }
    }

    newRow = newRow.concat(Array(Math.max(0, size - newRow.length)).fill(0));

    return {
      newRow,
      rowMergedBlocks,
      scoreGain,
      maxNewBlockValue: maxMergedValue,
    };
  }

  getCoordAt(direction, rowIndex, colIndex) {
    const { left, right, up, down } = Game.DIRECTIONS;

    switch (direction) {
      case left:
        return [rowIndex, colIndex];

      case right:
        return [rowIndex, this.size - 1 - colIndex];

      case up:
        return [colIndex, rowIndex];

      case down:
        return [this.size - 1 - colIndex, rowIndex];
    }
  }

  // #endregion Move pipeline

  // #region Spawning & Rules
  addBlock() {
    const { board: state, newBlocksKeys: newBlocks } = this;
    const zeroBlocks = [];

    const getNewBlockValue = () => (Math.random() < 0.9 ? 2 : 4);

    state.forEach((row, rowIndex) =>
      row.forEach((value, colIndex) => {
        if (!value) {
          zeroBlocks.push([rowIndex, colIndex]);
        }
      }),
    );

    if (zeroBlocks.length === 0) {
      return;
    }

    const newBlockIndex = Math.floor(Math.random() * zeroBlocks.length);
    const [zeroRow, zeroCol] = zeroBlocks[newBlockIndex];

    state[zeroRow][zeroCol] = getNewBlockValue();
    newBlocks.push(Game.coordKey(zeroRow, zeroCol));
  }
  addInitialBlocks() {
    for (let i = 0; i < this.startBlockCount; i++) {
      this.addBlock();
    }
  }
  hasNextMove() {
    const { board: state, size } = this;

    for (let rowIndex = 0; rowIndex < size; rowIndex++) {
      for (let colIndex = 0; colIndex < size; colIndex++) {
        const value = state[rowIndex][colIndex];

        if (
          !value ||
          value === state[rowIndex + 1]?.[colIndex] ||
          value === state[rowIndex][colIndex + 1]
        ) {
          return true;
        }
      }
    }

    return false;
  }

  // #endregion Spawning & Rules

  // #region Board Helpers
  createEmptyBoard() {
    const { size } = this;

    return Array.from({ length: size }, () => Array(size).fill(0));
  }

  cloneBoard(board) {
    return board.map((row) => row.map((cell) => Number(cell)));
  }
  // #endregion Board Helpers

  // #endregion

  // #region UI & Events
  initUIEvents() {
    this.gameUI.startButton?.addEventListener('click', this.startButtonHandler);
    document.addEventListener('keydown', this.keyDownHandler);
  }

  keyDownHandler = (e) => {
    const { playing, win } = Game.STATUSES;

    if (this.status !== playing && this.status !== win) {
      return;
    }

    if (!Object.values(Game.DIRECTIONS).includes(e.key)) {
      return;
    }

    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    e.preventDefault();

    const { left, right, up, down } = Game.DIRECTIONS;

    switch (e.key) {
      case left:
        this.moveLeft();
        break;
      case right:
        this.moveRight();
        break;
      case up:
        this.moveUp();
        break;
      case down:
        this.moveDown();
        break;
    }
  };

  showRestartButton() {
    const startButton = this.gameUI.startButton;

    if (!startButton) {
      return;
    }

    startButton.textContent = 'Restart';
    startButton.classList.remove('start');
    startButton.classList.add('restart');
  }

  startButtonHandler = (e) => {
    if (this.status === Game.STATUSES.idle) {
      this.start();
    } else {
      this.restart();
    }
  };

  hideMessages() {
    ['messageLose', 'messageWin', 'messageStart'].forEach((field) => {
      this.gameUI[field]?.classList.add('hidden');
    });
  }

  setGameStatus(newStatus) {
    const { win, lose } = Game.STATUSES;

    if (newStatus !== win && newStatus !== lose) {
      return;
    }

    this.status = newStatus;

    if (newStatus === lose) {
      this.gameUI.messageLose?.classList.remove('hidden');
    }

    if (newStatus === win) {
      this.gameUI.messageWin?.classList.remove('hidden');
    }
  }

  render() {
    const { gameUI, score, size } = this;

    if (!gameUI.gameField) {
      return;
    }

    gameUI.gameScore.textContent = score;

    for (let rowIndex = 0; rowIndex < size; rowIndex++) {
      for (let colIndex = 0; colIndex < size; colIndex++) {
        const block = gameUI.gameField.children[rowIndex].children[colIndex];

        this.renderCell(block, rowIndex, colIndex);
      }
    }
  }

  renderCell(cellElement, row, col) {
    const { board, newBlocksKeys, mergedBlocksKeys } = this;
    const cellKey = Game.coordKey(row, col);
    const value = board[row][col];
    const classes = ['field-cell'];

    if (value) {
      classes.push(`field-cell--${value}`);

      if (newBlocksKeys.includes(cellKey)) {
        classes.push('field-cell--new');
      }

      if (mergedBlocksKeys.includes(cellKey)) {
        classes.push('field-cell--join');
      }
    }

    cellElement.textContent = value || '';
    cellElement.className = classes.join(' ');
  }

  // #endregion
}

module.exports = Game;
