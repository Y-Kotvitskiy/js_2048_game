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
  status = Game.STATUSES.idle;
  state;
  size = 4;
  startBlockCount = 2;
  score = 0;
  maxScore = 2048;
  lastMoveKey = null;
  isBlocksChanged = true;
  newBlocksCoord = [];
  mergedBlocksCoord = [];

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
    // initialState = LOSE_STATE;

    if (initialState) {
      this.state = initialState;
    } else {
      this.resetState();
    }
    this.gameUI = gameUI;
    this.initUIEvents();
  }

  resetState() {
    const { size } = this;

    this.state = Array.from({ length: this.size }, () => Array(size).fill(0));
  }

  showState() {
    const {
      gameUI,
      score,
      state,
      size,
      newBlocksCoord: newBlocks,
      mergedBlocksCoord: mergedBlocks,
    } = this;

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
        const block =
          this.gameUI.gameField.children[rowIndex].children[colIndex];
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

  // #region MOVE

  getCoordAt(direction, rowIndex, colIndex) {
    switch (direction) {
      case Game.moveKeys.left:
        return [rowIndex, colIndex];

      case Game.moveKeys.right:
        return [rowIndex, this.size - 1 - colIndex];

      case Game.moveKeys.up:
        return [colIndex, rowIndex];

      case Game.moveKeys.down:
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
    const { state, mergedBlocksCoord: mergedBlocks, slideBlocksLeft } = this;

    mergedBlocks.length = 0;

    for (let rowIndex = 0; rowIndex < this.size; rowIndex++) {
      const coords = Array.from({ length: this.size }, (_, colIndex) =>
        this.getCoordAt(direction, rowIndex, colIndex),
      );
      const { newRow, rowMergedBlocks, scoreGain, maxNewBlockValue } =
        slideBlocksLeft(coords.map(([row, col]) => this.state[row][col]));

      if (maxNewBlockValue === this.maxScore) {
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

    const prevState = JSON.stringify(this.state);

    this.slideBlocks(direction);

    if (!this.hasNextMove() && this.status === playing) {
      this.setGameStatus(lose);

      return;
    }

    if (JSON.stringify(this.state) === prevState) {
      return;
    }

    this.newBlocksCoord.length = 0;
    this.addBlock();
    this.showState();
  }

  moveLeft() {
    this.move(Game.moveKeys.left);
  }

  moveRight() {
    this.move(Game.moveKeys.right);
  }

  moveUp() {
    this.move(Game.moveKeys.up);
  }

  moveDown() {
    this.move(Game.moveKeys.down);
  }
  // #endregion

  // #region GET STATUSES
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
    return this.state.map((row) => row.map((block) => Number(block)));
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

  // #endregion

  /**
   * Starts the game.
   */
  start() {
    if (this.status !== Game.STATUSES.idle) {
      this.resetState();
    }

    this.status = Game.STATUSES.playing;
    this.score = 0;
    this.hideMessages();

    for (let i = 0; i < this.startBlockCount; i++) {
      this.addBlock();
    }
    this.showState();
  }

  initUIEvents() {
    this.gameUI.startButton.addEventListener('click', this.startHandler);
    document.addEventListener('keydown', this.moveKeyHandler);
  }

  startHandler = (e) => {
    this.gameUI.startButton.textContent = 'Restart';
    this.gameUI.startButton.classList.remove('start');
    this.gameUI.startButton.classList.add('restart');
    this.start();
  };

  moveKeyHandler = (e) => {
    if (this.getStatus() !== Game.STATUSES.playing) {
      return;
    }

    if (!Object.values(Game.moveKeys).includes(e.key)) {
      return;
    }

    document.activeElement.blur();

    e.preventDefault();

    this.isBlocksChanged = false;

    switch (e.key) {
      case Game.moveKeys.left:
        this.moveLeft();
        break;
      case Game.moveKeys.right:
        this.moveRight();
        break;
      case Game.moveKeys.up:
        this.moveUp();
        break;
      case Game.moveKeys.down:
        this.moveDown();
        break;
    }
  };

  /**
   * Resets the game.
   */
  restart() {
    this.start();
  }

  hasNextMove() {
    const { state, size } = this;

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
    const { state, getNewBlockValue, newBlocksCoord: newBlocks } = this;
    const zeroBlocks = [];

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

  getNewBlockValue() {
    return Math.random() < 0.9 ? 2 : 4;
  }

  hideMessages() {
    ['messageLose', 'messageWin', 'messageStart'].forEach((field) => {
      this.gameUI[field].classList.add('hidden');
    });
  }

  setGameStatus(newStatus) {
    if (newStatus === Game.STATUSES.lose) {
      this.status = Game.STATUSES.lose;
      this.gameUI.messageLose.classList.remove('hidden');

      return;
    }

    if (newStatus === Game.STATUSES.win) {
      this.status = Game.STATUSES.win;
      this.gameUI.messageWin.classList.remove('hidden');
    }
  }
}

Game.STATUSES = {
  idle: 'idle',
  playing: 'playing',
  win: 'win',
  lose: 'lose',
};

Game.moveKeys = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  up: 'ArrowUp',
  down: 'ArrowDown',
};

module.exports = Game;
