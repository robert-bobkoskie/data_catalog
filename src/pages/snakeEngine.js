import PF from 'pathfinding';

export const DIRECTIONS = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};
export const MAX_LEVEL = 8;
export const FOOD_PER_LEVEL = 5;
export const cellKey = cell => `${cell.x},${cell.y}`;
const sameCell = (first, second) => first.x === second.x && first.y === second.y;
const inside = (cell, bounds) => cell.x >= 0 && cell.y >= 0 && cell.x < bounds.columns && cell.y < bounds.rows;
const randomInt = (minimum, maximum, random) => minimum + Math.floor(random() * (maximum - minimum + 1));

export const createLayout = (level, bounds, snake, previous = { walls: [], rooms: [], barriers: [] }, random = Math.random) => {
  const walls = [...previous.walls];
  const rooms = [...previous.rooms];
  const barriers = [...previous.barriers];
  const regions = [...rooms, ...barriers];
  const fits = region => {
    if (region.x < 3 || region.y < 3 || region.x + region.width > bounds.columns - 3 || region.y + region.height > bounds.rows - 3) return false;
    if (snake.some(segment => segment.x >= region.x - 3 && segment.x <= region.x + region.width + 2 && segment.y >= region.y - 3 && segment.y <= region.y + region.height + 2)) return false;
    return regions.every(existing => region.x + region.width + 3 <= existing.x || existing.x + existing.width + 3 <= region.x || region.y + region.height + 3 <= existing.y || existing.y + existing.height + 3 <= region.y);
  };
  const desiredRooms = Math.floor((level - 1) / 2);
  for (let attempt = 0; attempt < 100 && rooms.length < desiredRooms; attempt += 1) {
    const width = Math.min(10, bounds.columns - 6);
    const height = Math.min(8, bounds.rows - 6);
    if (width < 7 || height < 7) break;
    const room = {
      x: randomInt(3, bounds.columns - width - 3, random),
      y: randomInt(3, bounds.rows - height - 3, random),
      width,
      height,
    };
    if (!fits(room)) continue;
    const gapX = Math.floor((width - 3) / 2);
    const gapY = Math.floor((height - 3) / 2);
    for (let offset = 0; offset < width; offset += 1) {
      if (offset >= gapX && offset < gapX + 3) continue;
      walls.push({ x: room.x + offset, y: room.y }, { x: room.x + offset, y: room.y + height - 1 });
    }
    for (let offset = 1; offset < height - 1; offset += 1) {
      if (offset >= gapY && offset < gapY + 3) continue;
      walls.push({ x: room.x, y: room.y + offset }, { x: room.x + width - 1, y: room.y + offset });
    }
    rooms.push(room);
    regions.push(room);
  }
  for (let attempt = 0; attempt < 80 && barriers.length < level + 1; attempt += 1) {
    const horizontal = random() > 0.5;
    const length = randomInt(3, 5, random);
    const barrier = {
      x: randomInt(3, bounds.columns - 8, random),
      y: randomInt(3, bounds.rows - 8, random),
      width: horizontal ? length : 1,
      height: horizontal ? 1 : length,
    };
    if (!fits(barrier)) continue;
    for (let offset = 0; offset < length; offset += 1) {
      walls.push({ x: barrier.x + (horizontal ? offset : 0), y: barrier.y + (horizontal ? 0 : offset) });
    }
    barriers.push(barrier);
    regions.push(barrier);
  }
  return { walls, rooms, barriers };
};

export const placeFood = (bounds, walls, snake, random = Math.random) => {
  const occupied = new Set([...walls, ...snake].map(cellKey));
  const grid = new PF.Grid(bounds.columns, bounds.rows);
  [...walls, ...snake.slice(1)].forEach(cell => grid.setWalkableAt(cell.x, cell.y, false));
  const candidates = [];
  for (let row = 0; row < bounds.rows; row += 1) {
    for (let column = 0; column < bounds.columns; column += 1) {
      const cell = { x: column, y: row };
      if (!occupied.has(cellKey(cell))) candidates.push(cell);
    }
  }
  const finder = new PF.AStarFinder({ diagonalMovement: PF.DiagonalMovement.Never });
  while (candidates.length > 0) {
    const index = Math.floor(random() * candidates.length);
    const candidate = candidates[index];
    candidates[index] = candidates[candidates.length - 1];
    candidates.pop();
    const path = finder.findPath(snake[0].x, snake[0].y, candidate.x, candidate.y, grid.clone());
    if (path.length > 1) return candidate;
  }
  return null;
};

export const createSnakeGame = (bounds, startingLevel = 1, random = Math.random) => {
  const snake = Array.from({ length: 4 }, (_, index) => ({ x: 5 - index, y: 2 }));
  const layout = createLayout(startingLevel, bounds, snake, undefined, random);
  return {
    bounds,
    snake,
    layout,
    food: placeFood(bounds, layout.walls, snake, random),
    direction: DIRECTIONS.right,
    turns: [],
    score: 0,
    level: startingLevel,
    startingLevel,
    started: false,
    paused: false,
    over: false,
    won: false,
  };
};

export const queueTurn = (game, direction) => {
  if (!game.started || game.paused || game.over || game.turns.length >= 2) return game;
  const pending = game.turns[game.turns.length - 1] || game.direction;
  if (sameCell(pending, direction) || (pending.x === -direction.x && pending.y === -direction.y)) return game;
  return { ...game, turns: [...game.turns, direction] };
};

export const getStepDelay = (speed, level, boosted = false) => {
  const delay = Math.max(90, 330 - speed * 40 - (level - 1) * 12);
  return boosted ? Math.max(45, delay / 2) : delay;
};

export const stepSnake = (game, random = Math.random) => {
  if (!game.started || game.paused || game.over) return game;
  const direction = game.turns[0] || game.direction;
  const head = { x: game.snake[0].x + direction.x, y: game.snake[0].y + direction.y };
  const eating = game.food !== null && sameCell(head, game.food);
  const body = eating ? game.snake : game.snake.slice(0, -1);
  if (!inside(head, game.bounds) || body.some(segment => sameCell(segment, head)) || game.layout.walls.some(wall => sameCell(wall, head))) {
    return { ...game, over: true, turns: [] };
  }
  const snake = [head, ...body];
  const score = game.score + (eating ? 1 : 0);
  const level = Math.min(MAX_LEVEL, game.startingLevel + Math.floor(score / FOOD_PER_LEVEL));
  const layout = level > game.level ? createLayout(level, game.bounds, snake, game.layout, random) : game.layout;
  const food = eating || !game.food ? placeFood(game.bounds, layout.walls, snake, random) : game.food;
  const won = snake.length + layout.walls.length === game.bounds.columns * game.bounds.rows;
  return { ...game, snake, direction, turns: game.turns.slice(1), score, level, layout, food, won, over: won };
};