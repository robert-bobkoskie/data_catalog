import { Block, SHAPES } from '../assets/types';
import { clearLines, getEmptyBoard, hasCollisions } from './useTetrisBoard';

export const shuffleBag = (random = Math.random) => {
  const bag = Object.values(Block);
  for (let index = bag.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(random() * (index + 1));
    [bag[index], bag[swap]] = [bag[swap], bag[index]];
  }
  return bag;
};

const fillQueue = (queue, random) => {
  const next = [...queue];
  while (next.length < 7) next.push(...shuffleBag(random));
  return next;
};

const spawnPiece = type => ({
  type,
  shape: SHAPES[type].shape.map(row => [...row]),
  row: -SHAPES[type].shape.findIndex(row => row.some(Boolean)),
  column: type === 'O' ? 4 : 3,
});

export const getPieceCells = piece => piece ? piece.shape.flatMap((row, rowIndex) => row.flatMap((occupied, columnIndex) => occupied
  ? [{ row: piece.row + rowIndex, column: piece.column + columnIndex, type: piece.type }] : [])) : [];

const collides = (board, piece) => hasCollisions(board, piece.shape, piece.row, piece.column);
const grounded = (board, piece) => collides(board, { ...piece, row: piece.row + 1 });
export const getFallDelay = level => Math.max(80, 800 * Math.pow(0.82, level - 1));

export const createTetrisGame = (random = Math.random) => {
  const queue = shuffleBag(random);
  const active = spawnPiece(queue.shift());
  return {
    board: getEmptyBoard(), active, queue: fillQueue(queue, random),
    held: null, holdUsed: false, score: 0, lines: 0, level: 1,
    started: false, paused: false, over: false,
    fallElapsed: 0, lockElapsed: 0, lockResets: 0,
    clearedRows: [], clearSerial: 0,
  };
};

export const getGhost = game => {
  if (!game.active) return null;
  let ghost = { ...game.active };
  while (!grounded(game.board, ghost)) ghost = { ...ghost, row: ghost.row + 1 };
  return ghost;
};

const nextPiece = (game, random) => {
  const queue = fillQueue(game.queue, random);
  const active = spawnPiece(queue.shift());
  return {
    ...game, active, queue: fillQueue(queue, random),
    fallElapsed: 0, lockElapsed: 0, lockResets: 0,
    over: collides(game.board, active),
  };
};

export const lockPiece = (game, random = Math.random) => {
  const cells = getPieceCells(game.active);
  if (cells.some(cell => cell.row < 0)) return { ...game, over: true };
  const merged = game.board.map(row => [...row]);
  cells.forEach(cell => { merged[cell.row][cell.column] = cell.type; });
  const { board, linesCleared, clearedRows } = clearLines(merged);
  const lines = game.lines + linesCleared;
  return nextPiece({
    ...game, board, lines, holdUsed: false,
    score: game.score + [0, 100, 300, 500, 800][linesCleared] * game.level,
    level: Math.min(20, 1 + Math.floor(lines / 10)),
    clearedRows,
    clearSerial: game.clearSerial + (linesCleared > 0 ? 1 : 0),
  }, random);
};

const adjustPiece = (game, active) => {
  if (collides(game.board, active)) return game;
  const reset = grounded(game.board, game.active) && game.lockResets < 15;
  return { ...game, active, lockElapsed: reset ? 0 : game.lockElapsed, lockResets: game.lockResets + (reset ? 1 : 0) };
};

export const tetrisAction = (game, action, random = Math.random) => {
  if (action === 'start') return { ...createTetrisGame(random), started: true };
  if (!game.started || game.over) return game;
  if (action === 'pause') return { ...game, paused: !game.paused };
  if (game.paused) return game;
  if (action === 'left' || action === 'right') return adjustPiece(game, { ...game.active, column: game.active.column + (action === 'left' ? -1 : 1) });
  if (action === 'rotate' || action === 'counterRotate') {
    if (game.active.type === 'O') return game;
    const shape = game.active.shape;
    const rotated = shape.map((row, rowIndex) => row.map((_, columnIndex) => action === 'rotate'
      ? shape[shape.length - 1 - columnIndex][rowIndex]
      : shape[columnIndex][shape.length - 1 - rowIndex]));
    const offsets = [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [0, -2]];
    for (const [columnOffset, rowOffset] of offsets) {
      const active = { ...game.active, shape: rotated, column: game.active.column + columnOffset, row: game.active.row + rowOffset };
      if (!collides(game.board, active)) return adjustPiece(game, active);
    }
    return game;
  }
  if (action === 'softDrop') {
    if (grounded(game.board, game.active)) return game;
    return { ...game, active: { ...game.active, row: game.active.row + 1 }, score: game.score + 1, fallElapsed: 0, lockElapsed: 0 };
  }
  if (action === 'hardDrop') {
    const active = getGhost(game);
    return lockPiece({ ...game, active, score: game.score + (active.row - game.active.row) * 2 }, random);
  }
  if (action === 'hold' && !game.holdUsed) {
    const held = game.active.type;
    if (!game.held) return { ...nextPiece(game, random), held, holdUsed: true };
    const active = spawnPiece(game.held);
    return { ...game, active, held, holdUsed: true, fallElapsed: 0, lockElapsed: 0, lockResets: 0, over: collides(game.board, active) };
  }
  return game;
};

export const advanceTetris = (game, milliseconds, random = Math.random) => {
  if (!game.started || game.paused || game.over) return game;
  const delta = Math.min(50, milliseconds);
  let active = game.active;
  let fallElapsed = game.fallElapsed + delta;
  const delay = getFallDelay(game.level);
  if (fallElapsed >= delay) {
    fallElapsed %= delay;
    if (!grounded(game.board, active)) active = { ...active, row: active.row + 1 };
  }
  const lockElapsed = grounded(game.board, active) ? game.lockElapsed + delta : 0;
  const next = { ...game, active, fallElapsed, lockElapsed };
  return lockElapsed >= 500 ? lockPiece(next, random) : next;
};