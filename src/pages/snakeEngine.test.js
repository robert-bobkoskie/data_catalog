import { cellKey, createLayout, createSnakeGame, DIRECTIONS, getStepDelay, placeFood, queueTurn, stepSnake } from './snakeEngine';

const bounds = { columns: 40, rows: 28 };
const seededRandom = seed => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const reachable = (bounds, walls, start) => {
  const blocked = new Set(walls.map(cellKey));
  const visited = new Set([cellKey(start)]);
  const queue = [start];
  for (let index = 0; index < queue.length; index += 1) {
    for (const direction of Object.values(DIRECTIONS)) {
      const cell = { x: queue[index].x + direction.x, y: queue[index].y + direction.y };
      const key = cellKey(cell);
      if (cell.x < 0 || cell.y < 0 || cell.x >= bounds.columns || cell.y >= bounds.rows || blocked.has(key) || visited.has(key)) continue;
      visited.add(key);
      queue.push(cell);
    }
  }
  return visited;
};

test.each([{ columns: 18, rows: 14 }, bounds, { columns: 64, rows: 40 }])('layouts remain fully connected with protected entrances on %j', board => {
  for (let seed = 1; seed <= 20; seed += 1) {
    const random = seededRandom(seed);
    const snake = [{ x: 5, y: Math.floor(board.rows / 2) }];
    let layout;
    for (let level = 1; level <= 8; level += 1) {
      layout = createLayout(level, board, snake, layout, random);
      const visited = reachable(board, layout.walls, snake[0]);
      expect(visited.size + layout.walls.length).toBe(board.columns * board.rows);
      expect(layout.walls.some(wall => Math.abs(wall.x - snake[0].x) <= 3 && Math.abs(wall.y - snake[0].y) <= 3)).toBe(false);
      const occupied = new Set(layout.walls.map(cellKey));
      for (const room of layout.rooms) {
        for (let offset = 0; offset < 3; offset += 1) {
          const gapX = room.x + Math.floor((room.width - 3) / 2) + offset;
          const gapY = room.y + Math.floor((room.height - 3) / 2) + offset;
          expect(occupied.has(cellKey({ x: gapX, y: room.y }))).toBe(false);
          expect(occupied.has(cellKey({ x: gapX, y: room.y + room.height - 1 }))).toBe(false);
          expect(occupied.has(cellKey({ x: room.x, y: gapY }))).toBe(false);
          expect(occupied.has(cellKey({ x: room.x + room.width - 1, y: gapY }))).toBe(false);
        }
      }
    }
  }
});

test('higher difficulty can add rooms without replacing existing walls', () => {
  const snake = [{ x: 5, y: 14 }];
  const first = createLayout(3, bounds, snake, undefined, seededRandom(42));
  const later = createLayout(8, bounds, snake, first, seededRandom(99));
  expect(first.rooms.length).toBeGreaterThan(0);
  expect(later.walls).toEqual(expect.arrayContaining(first.walls));
  expect(later.rooms.length).toBeGreaterThanOrEqual(first.rooms.length);
});

test('phone-sized games have room for accessible rooms and a clear starting lane', () => {
  const board = { columns: 18, rows: 24 };
  for (let seed = 1; seed <= 20; seed += 1) {
    const game = createSnakeGame(board, 8, seededRandom(seed));
    expect(game.layout.rooms.length).toBeGreaterThan(0);
    expect(game.layout.walls.some(wall => wall.y === game.snake[0].y)).toBe(false);
    expect(reachable(board, game.layout.walls, game.snake[0]).size + game.layout.walls.length).toBe(board.columns * board.rows);
  }
});

test('food never spawns in a sealed area or on the snake', () => {
  const board = { columns: 10, rows: 8 };
  const walls = Array.from({ length: 8 }, (_, y) => ({ x: 4, y }));
  const snake = [{ x: 2, y: 3 }, { x: 1, y: 3 }];
  for (let seed = 1; seed <= 30; seed += 1) {
    const food = placeFood(board, walls, snake, seededRandom(seed));
    expect(food.x).toBeLessThan(4);
    expect(snake.map(cellKey)).not.toContain(cellKey(food));
  }
});

test('food placement respects body-blocked routes and terminates when no cell is reachable', () => {
  const board = { columns: 3, rows: 3 };
  const snake = [{ x: 1, y: 1 }, { x: 0, y: 1 }, { x: 1, y: 0 }, { x: 2, y: 1 }, { x: 1, y: 2 }];
  expect(placeFood(board, [], snake)).toBeNull();
  const full = Array.from({ length: 9 }, (_, index) => ({ x: index % 3, y: Math.floor(index / 3) }));
  expect(placeFood(board, [], full)).toBeNull();
});

test('turn queue prevents reversals and consumes one turn per step', () => {
  let game = { ...createSnakeGame(bounds), started: true };
  expect(queueTurn(game, DIRECTIONS.left)).toBe(game);
  game = queueTurn(queueTurn(game, DIRECTIONS.up), DIRECTIONS.left);
  expect(queueTurn(game, DIRECTIONS.down)).toBe(game);
  game = stepSnake(game);
  expect(game.direction).toEqual(DIRECTIONS.up);
  expect(stepSnake(game).direction).toEqual(DIRECTIONS.left);
});

test('growth advances difficulty every five pellets and keeps existing walls until then', () => {
  let game = { ...createSnakeGame(bounds), started: true };
  const originalLayout = game.layout;
  for (let pellet = 1; pellet <= 5; pellet += 1) {
    game = { ...game, food: { x: game.snake[0].x + 1, y: game.snake[0].y } };
    game = stepSnake(game, seededRandom(pellet));
    expect(game.score).toBe(pellet);
    expect(game.snake).toHaveLength(4 + pellet);
    expect(game.level).toBe(pellet < 5 ? 1 : 2);
    expect(game.layout === originalLayout).toBe(pellet < 5);
    expect(reachable(bounds, [...game.layout.walls, ...game.snake.slice(1)], game.snake[0]).has(cellKey(game.food))).toBe(true);
  }
});

test('tail cell is safe when it moves away, but walls and body collisions end the game', () => {
  const game = { ...createSnakeGame(bounds), started: true, food: { x: 20, y: 20 }, snake: [{ x: 2, y: 2 }, { x: 2, y: 3 }, { x: 1, y: 3 }, { x: 1, y: 2 }], direction: DIRECTIONS.left };
  expect(stepSnake(game).over).toBe(false);
  expect(stepSnake({ ...game, layout: { ...game.layout, walls: [{ x: 1, y: 2 }] } }).over).toBe(true);
  expect(stepSnake({ ...game, direction: DIRECTIONS.down }).over).toBe(true);
  expect(stepSnake({ ...game, snake: [{ x: 0, y: 0 }] }).over).toBe(true);
});

test('pause freezes movement; boost is faster and levels have a bounded speed increase', () => {
  const game = { ...createSnakeGame(bounds), started: true, paused: true };
  expect(stepSnake(game)).toBe(game);
  expect(queueTurn(game, DIRECTIONS.up)).toBe(game);
  expect(getStepDelay(3, 1, true)).toBe(getStepDelay(3, 1) / 2);
  expect(getStepDelay(3, 8)).toBeLessThan(getStepDelay(3, 1));
  expect(getStepDelay(5, 8, true)).toBeGreaterThanOrEqual(45);
});

test('filling the last free cell wins instead of looping forever to find food', () => {
  const game = { ...createSnakeGame(bounds), started: true, bounds: { columns: 2, rows: 2 }, layout: { walls: [], rooms: [], barriers: [] }, snake: [{ x: 0, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 1 }], food: { x: 1, y: 0 } };
  const next = stepSnake(game);
  expect(next.won).toBe(true);
  expect(next.over).toBe(true);
  expect(next.food).toBeNull();
});