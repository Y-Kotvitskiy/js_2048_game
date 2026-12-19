/* eslint-disable no-new-wrappers */
'use strict';

/**
 * This class represents the game.
 * Now it has a basic structure, that is needed for testing.
 * Feel free to add more props and methods if needed.
 */

class Game {
  status = Game.STATUSES.idle;
  state;
  round = 0;
  size = 4;
  startBlockCount = 2;
  score = 0;
  maxScore = 2048;
  lastMoveKey = null;
  isBlocksChanged = true;
  newBlocks = [];
  mergedBlocks = [];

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
    initialState = [
      [2, 2, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];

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
    const { gameUI, score, state, size, newBlocks, mergedBlocks } = this;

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

  // slideBlocksLeft(acs = true) {
  //   this.sortBlocks(acs);
  //   this.joinBlocks(acs);
  //   this.sortBlocks(acs);
  // }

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
    let newRow = row.filter(Boolean);

    for (let i = 0; i < newRow.length; i++) {
      if (newRow[i] === newRow[i + 1]) {
        newRow[i] *= 2;
        newRow.splice(i + 1, 1);
        rowMergedBlocks.push(i);
      }
    }

    newRow = newRow.concat(Array(Math.max(0, size - newRow.length)).fill(0));

    return { newRow, rowMergedBlocks };
  }

  slideBlocks(direction) {
    const { state, mergedBlocks, slideBlocksLeft } = this;

    mergedBlocks.length = 0;
    for (let rowIndex = 0; rowIndex < this.size; rowIndex++) {
      const coords = Array.from({ length: this.size }, (_, colIndex) =>
        this.getCoordAt(direction, rowIndex, colIndex),
      );
      const { newRow, rowMergedBlocks } = slideBlocksLeft(
        coords.map(([row, col]) => this.state[row][col]),
      );

      newRow.forEach((value, colIndex) => {
        const [row, col] = coords[colIndex];
        this.state[row][col] = value;
      });

      rowMergedBlocks.forEach((colIndex) => {
        const [row, col] = coords[colIndex];
        mergedBlocks.push(Game.coordKey(row, col));
      });
    }
  }

  move(direction) {
    this.round++;
    this.slideBlocks(direction);
    this.newBlocks.length = 0;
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
  restart() {}

  canMove = (key) => {
    const result =
      this.isBlocksChanged ||
      (!this.isBlocksChanged && this.lastMoveKey !== key);

    if (result) {
      this.lastMoveKey = key;
    }

    return result;
  };

  addBlock() {
    const { state, getNewBlockValue, newBlocks } = this;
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
    const [row, col] = zeroBlocks[newBlockIndex];

    state[row][col] = getNewBlockValue();
    newBlocks.push(Game.coordKey(row, col));
  }

  sortBlocks = (acs = true) => {
    const setChanged = (value) => {
      if (value === -1) {
        this.isBlocksChanged = true;
      }
    };

    const sortAsc = (a, b) => {
      const result = +Boolean(a) - +Boolean(b);

      setChanged(result);

      return result;
    };

    const sortDesc = (a, b) => {
      const result = +Boolean(b) - +Boolean(a);

      setChanged(result);

      return result;
    };

    for (const row of this.state) {
      if (acs) {
        row.sort(sortAsc);
      } else {
        row.sort(sortDesc);
      }
    }
  };

  joinBlocks = (acs = true) => {
    for (const row of this.state) {
      for (let i = 0; i < row.length - 1; i++) {
        if (row[i]) {
          if (Number(row[i]) === Number(row[i + 1])) {
            if (acs) {
              row[i] = 0;
              row[i + 1] = new Number(row[i + 1] * 2);
              this.score += row[i + 1];
              row[i + 1].gameRound = this.round;
              this.setGameStatus(null, Number(row[i + 1]));
            } else {
              row[i] = new Number(row[i] * 2);
              this.score += row[i];
              row[i].gameRound = this.round;
              this.setGameStatus(null, Number(row[i]));
              row[i + 1] = 0;
            }
            i++;
          }
        }
      }
    }
  };

  getNewBlockValue() {
    return Math.random() < 0.9 ? 2 : 4;
  }

  transposeState() {
    const newState = [];

    for (let col = 0; col < this.size; col++) {
      const newRow = [];

      newState.push(newRow);

      for (let row = 0; row < this.size; row++) {
        newRow.push(this.state[row][col]);
      }
    }
    this.state = newState;
    [this.size, this.size] = [this.size, this.size];
    this.isTranspose = !this.isTranspose;
  }

  canMakeMove() {
    const stateHavePairs = () => {
      for (const row of this.state) {
        for (let column = 0; column < this.size - 1; column++) {
          if (Number(row[column]) === Number(row[column + 1])) {
            return true;
          }
        }
      }

      return false;
    };

    if (stateHavePairs()) {
      return true;
    }

    this.transposeState();

    if (stateHavePairs()) {
      this.transposeState();

      return true;
    }
    this.transposeState();

    return false;
  }

  hideMessages() {
    ['messageLose', 'messageWin', 'messageStart'].forEach((field) => {
      this.gameUI[field].classList.add('hidden');
    });
  }

  setGameStatus(newStatus = null, blockValue = 0) {
    if (newStatus === Game.STATUSES.lose) {
      this.status = Game.STATUSES.lose;
      this.gameUI.messageLose.classList.remove('hidden');

      return;
    }

    if (blockValue >= this.maxScore) {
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
