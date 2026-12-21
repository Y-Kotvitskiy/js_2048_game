/* eslint-disable no-new-wrappers */
'use strict';

/**
 * This class represents the game.
 * Now it has a basic structure, that is needed for testing.
 * Feel free to add more props and methods if needed.
 */

// const LOSE_STATE = [
//   [4, 16, 4, 2],
//   [16, 64, 16, 256],
//   [4, 2, 8, 2],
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

  static MOVE_KEYS = {
    left: 'ArrowLeft',
    right: 'ArrowRight',
    up: 'ArrowUp',
    down: 'ArrowDown',
  };
  // #endregion

  // #region State & Config
  status = Game.STATUSES.idle;
  board = [];
  size = 4;
  startBlockCount = 2;
  score = 0;
  winBlock = 2048;
  newBlocksKeys = [];
  mergedBlocksKeys = [];
  hasMoved = false;

  static coordKey(row, col) {
    return `${row}-${col}`;
  }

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
      this.board = initialState;
    } else {
      this.board = this.createInitialState();
    }

    this.gameUI = gameUI;
    this.initUIEvents();
  }
  // #endregion

  createInitialState() {
    const { size } = this;

    return Array.from({ length: size }, () => Array(size).fill(0));
  }

  // #region Public API (Tests & Controls)
  moveLeft() {
    this.move(Game.MOVE_KEYS.left);
  }

  moveRight() {
    this.move(Game.MOVE_KEYS.right);
  }

  moveUp() {
    this.move(Game.MOVE_KEYS.up);
  }

  moveDown() {
    this.move(Game.MOVE_KEYS.down);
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
    return this.board.map((row) => row.map((block) => Number(block)));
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
    this.board = this.createInitialState();
    this.addInitialBlocks();
    this.render();
  }

  // #endregion

  // #region Game Mechanics
  getCoordAt(direction, rowIndex, colIndex) {
    switch (direction) {
      case Game.MOVE_KEYS.left:
        return [rowIndex, colIndex];

      case Game.MOVE_KEYS.right:
        return [rowIndex, this.size - 1 - colIndex];

      case Game.MOVE_KEYS.up:
        return [colIndex, rowIndex];

      case Game.MOVE_KEYS.down:
        return [this.size - 1 - colIndex, rowIndex];
    }
  }

  slideBlocksLeft(row) {
    const size = row.length;
    const rowMergedBlocks = [];
    let scoreGain = 0;
    let maxNewBlockValue = -1;
    let newRow = row.filter(Boolean);

    for (let i = 0; i < newRow.length; i++) {
      if (newRow[i] === newRow[i + 1]) {
        newRow[i] *= 2;
        scoreGain += newRow[i];
        maxNewBlockValue = Math.max(maxNewBlockValue, newRow[i]);
        newRow.splice(i + 1, 1);
        rowMergedBlocks.push(i);
      }
    }

    newRow = newRow.concat(Array(Math.max(0, size - newRow.length)).fill(0));

    return {
      newRow,
      rowMergedBlocks,
      scoreGain,
      maxNewBlockValue,
    };
  }

  slideBlocks(direction) {
    const {
      board: state,
      mergedBlocksKeys: mergedBlocks,
      slideBlocksLeft,
    } = this;

    mergedBlocks.length = 0;

    for (let rowIndex = 0; rowIndex < this.size; rowIndex++) {
      const coords = Array.from({ length: this.size }, (_, colIndex) =>
        this.getCoordAt(direction, rowIndex, colIndex),
      );
      const { newRow, rowMergedBlocks, scoreGain, maxNewBlockValue } =
        slideBlocksLeft(coords.map(([row, col]) => this.board[row][col]));

      if (maxNewBlockValue === this.winBlock) {
        this.setGameStatus(Game.STATUSES.win);
      }

      this.score += scoreGain;

      newRow.forEach((value, colIndex) => {
        const [row, col] = coords[colIndex];

        state[row][col] = value;
      });

      rowMergedBlocks.forEach((colIndex) => {
        const [row, col] = coords[colIndex];

        mergedBlocks.push(Game.coordKey(row, col));
      });
    }
  }

  move(direction) {
    const { playing, win, lose } = Game.STATUSES;

    if (this.status !== playing && this.status !== win) {
      return;
    }

    if (!this.hasMoved) {
      this.hasMoved = true;
      this.showRestartButton();
    }

    const prevState = JSON.stringify(this.board);

    this.slideBlocks(direction);

    if (!this.hasNextMove() && this.status === playing) {
      this.setGameStatus(lose);

      return;
    }

    if (JSON.stringify(this.board) === prevState) {
      return;
    }

    this.newBlocksKeys.length = 0;
    this.addBlock();
    this.render();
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

  addBlock() {
    const { board: state, newBlocksKeys: newBlocks } = this;
    const zeroBlocks = [];

    const getNewBlockValue = () => (Math.random() < 0.9 ? 2 : 4);

    state.forEach((row, rowIndex) =>
      row.forEach((val, colIndex) => {
        if (!val) {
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
  // #endregion

  // #region UI & Events
  initUIEvents() {
    this.gameUI.startButton.addEventListener('click', this.startButtonHandler);
    document.addEventListener('keydown', this.keyDownHandler);
  }

  keyDownHandler = (e) => {
    if (this.getStatus() !== Game.STATUSES.playing) {
      return;
    }

    if (!Object.values(Game.MOVE_KEYS).includes(e.key)) {
      return;
    }

    document.activeElement?.blur?.();

    e.preventDefault();

    const { left, right, up, down } = Game.MOVE_KEYS;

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
      this.gameUI[field].classList.add('hidden');
    });
  }

  setGameStatus(newStatus) {
    const { win, lose } = Game.STATUSES;

    if (newStatus !== win && newStatus !== lose) {
      return;
    }

    this.status = newStatus;

    if (newStatus === lose) {
      this.gameUI.messageLose.classList.remove('hidden');
    }

    if (newStatus === win) {
      this.gameUI.messageWin.classList.remove('hidden');
    }
  }

  render() {
    const {
      gameUI,
      score,
      board: state,
      size,
      newBlocksKeys: newBlocks,
      mergedBlocksKeys: mergedBlocks,
    } = this;

    if (!gameUI.gameField) {
      return;
    }

    gameUI.gameScore.textContent = score;

    const getClasses = (row, coll, classes = []) => {
      const cellKey = Game.coordKey(row, coll);

      if (newBlocks.includes(cellKey)) {
        classes.push('field-cell--new');
      }

      if (mergedBlocks.includes(cellKey)) {
        classes.push('field-cell--join');
      }

      return classes.join(' ');
    };

    gameUI.gameScore.textContent = score;

    for (let rowIndex = 0; rowIndex < size; rowIndex++) {
      for (let colIndex = 0; colIndex < size; colIndex++) {
        const block = gameUI.gameField.children[rowIndex].children[colIndex];
        const value = state[rowIndex][colIndex];

        block.textContent = value || '';

        block.className = value
          ? getClasses(rowIndex, colIndex, [
              'field-cell',
              'field-cell--' + value,
            ])
          : 'field-cell';
      }
    }
  }

  // #endregion
}

module.exports = Game;
