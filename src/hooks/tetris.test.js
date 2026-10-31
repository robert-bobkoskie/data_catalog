import { clearLines, getEmptyBoard } from './useTetrisBoard';
import { advanceTetris, createTetrisGame, getFallDelay, getGhost, getPieceCells, lockPiece, shuffleBag, tetrisAction } from './tetrisEngine';

test.each([1, 2, 3, 4])('clears %s completed rows while preserving board height', count => {
  const board = getEmptyBoard();
  for (let row = 20 - count; row < 20; row += 1) board[row].fill('I');
  board[19 - count][2] = 'T';
  const result = clearLines(board);
  expect(result.linesCleared).toBe(count);
  expect(result.board).toHaveLength(20);
  expect(result.board[19][2]).toBe('T');
  expect(result.board[0].every(cell => cell === 'Empty')).toBe(true);
  expect(board[19][2]).toBe('I');
});

test('incomplete rows stay in place', () => {
  const board = getEmptyBoard();
  board[19].fill('S');
  board[19][4] = 'Empty';
  expect(clearLines(board).linesCleared).toBe(0);
  expect(clearLines(board).board).toEqual(board);
});

const running = () => ({ ...createTetrisGame(), started: true });
const horizontalBar = row => ({ type: 'I', shape: [[true, true, true, true]], row, column: 3 });

test('each shuffled bag contains all seven shapes exactly once', () => {
  const expected = ['I', 'J', 'L', 'O', 'S', 'T', 'Z'];
  expect(shuffleBag(() => 0).sort()).toEqual(expected);
  expect(shuffleBag(() => 0.9).sort()).toEqual(expected);
  const game = createTetrisGame();
  expect([game.active.type, ...game.queue.slice(0, 6)].sort()).toEqual(expected);
});

test.each([[1, 100], [2, 300], [3, 500], [4, 800]])('locking clears %s rows for %s points', (count, points) => {
  const game = running();
  game.active = { type: 'I', shape: Array.from({ length: 4 }, () => [true]), row: 16, column: 4 };
  for (let row = 20 - count; row < 20; row += 1) {
    game.board[row].fill('J');
    game.board[row][4] = 'Empty';
  }
  const next = lockPiece(game);
  expect(next.score).toBe(points);
  expect(next.lines).toBe(count);
  expect(next.board).toHaveLength(20);
  expect(next.clearedRows).toHaveLength(count);
  expect(game.board[19][4]).toBe('Empty');
});

test('level increases every ten lines and multiplies line-clear points', () => {
  const game = { ...running(), lines: 19, level: 2, active: horizontalBar(19) };
  game.board[19].fill('Z');
  game.board[19].fill('Empty', 3, 7);
  const next = lockPiece(game);
  expect(next.level).toBe(3);
  expect(next.score).toBe(200);
  expect(getFallDelay(3)).toBeLessThan(getFallDelay(2));
  expect(getFallDelay(20)).toBeGreaterThanOrEqual(80);
});

test('ghost matches hard-drop placement and awards two points per row', () => {
  const game = { ...running(), active: horizontalBar(0) };
  const ghost = getGhost(game);
  expect(ghost.row).toBe(19);
  const next = tetrisAction(game, 'hardDrop');
  expect(next.score).toBe(38);
  expect(getPieceCells(ghost).every(cell => next.board[cell.row][cell.column] === 'I')).toBe(true);
  expect(next.over).toBe(false);
});

test('soft drop awards points only for movement and never passes through the floor', () => {
  const game = { ...running(), active: horizontalBar(18) };
  const next = tetrisAction(game, 'softDrop');
  expect(next.active.row).toBe(19);
  expect(next.score).toBe(1);
  expect(tetrisAction(next, 'softDrop')).toBe(next);
});

test('hold is limited to once per piece and resets after locking', () => {
  const game = running();
  const held = tetrisAction(game, 'hold');
  expect(held.held).toBe(game.active.type);
  expect(held.active.type).toBe(game.queue[0]);
  expect(tetrisAction(held, 'hold')).toBe(held);
  const locked = tetrisAction(held, 'hardDrop');
  const swapped = tetrisAction(locked, 'hold');
  expect(swapped.active.type).toBe(game.active.type);
  expect(swapped.held).toBe(locked.active.type);
});

test('pause blocks gravity, movement, rotation, hold and both drop actions', () => {
  const game = tetrisAction(running(), 'pause');
  expect(advanceTetris(game, 50)).toBe(game);
  for (const action of ['left', 'right', 'rotate', 'counterRotate', 'softDrop', 'hardDrop', 'hold']) {
    expect(tetrisAction(game, action)).toBe(game);
  }
  expect(tetrisAction(game, 'pause').paused).toBe(false);
});

test('pieces can rotate at the ceiling and kick away from the floor', () => {
  const game = { ...running(), active: { type: 'I', shape: [[false, false, false, false], [false, false, false, false], [true, true, true, true], [false, false, false, false]], row: -2, column: 3 } };
  const rotated = tetrisAction(game, 'rotate');
  expect(rotated.active.shape).not.toEqual(game.active.shape);
  const onFloor = { ...game, active: { ...game.active, row: 17 } };
  const kicked = tetrisAction(onFloor, 'rotate');
  expect(kicked.active.shape).not.toEqual(onFloor.active.shape);
  expect(getPieceCells(kicked.active).every(cell => cell.row < 20)).toBe(true);
});

test('grounded pieces get a 500ms landing delay', () => {
  let game = { ...running(), active: horizontalBar(19) };
  for (let tick = 0; tick < 9; tick += 1) game = advanceTetris(game, 50);
  expect(game.board[19][3]).toBe('Empty');
  game = advanceTetris(game, 50);
  expect(game.board[19][3]).toBe('I');
});

test('spawn collision uses the newly committed board and zero-score losses are explicit', () => {
  const game = { ...running(), active: horizontalBar(0), queue: ['O', ...running().queue] };
  const next = lockPiece(game);
  expect(next.over).toBe(true);
  expect(next.score).toBe(0);
  expect(tetrisAction(next, 'left')).toBe(next);
});

test('restart clears score, lines, hold and pause state', () => {
  const game = { ...running(), score: 999, lines: 23, level: 3, held: 'T', paused: true, over: true };
  const next = tetrisAction(game, 'start');
  expect([next.score, next.lines, next.level]).toEqual([0, 0, 1]);
  expect(next.held).toBeNull();
  expect(next.paused).toBe(false);
  expect(next.over).toBe(false);
});