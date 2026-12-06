import { advanceGame, createGame, fireShot, spawnAsteroid, splitAsteroid, toggleShield } from './dejarikEngine';

const bounds = { width: 1000, height: 600 };
const settings = { speed: 1, frequency: 6000, impactZone: 3 };
const random = () => 0.5;
const rock = (tier = 2) => ({ ...spawnAsteroid(bounds, 1, random), x: 100, y: 100, vx: 0, vy: 0, tier, radius: [12, 24, 42][tier] });
const running = () => ({ ...createGame(bounds), started: true });
const tick = game => advanceGame(game, {}, bounds, 1 / 60, settings, random);

test('large and medium boulders split into separated smaller fragments with outward velocities', () => {
  const parent = { ...rock(), vx: 45 };
  const medium = splitAsteroid(parent, random);
  expect(medium).toHaveLength(2);
  expect(medium.every(fragment => fragment.tier === 1 && fragment.radius === 24)).toBe(true);
  expect(Math.hypot(medium[0].x - medium[1].x, medium[0].y - medium[1].y)).toBeGreaterThan(48);
  expect(medium[0].vx * medium[1].vx + medium[0].vy * medium[1].vy).toBeLessThan(0);
  const small = splitAsteroid(medium[0], random);
  expect(small.every(fragment => fragment.tier === 0 && fragment.radius === 12)).toBe(true);
  expect(splitAsteroid(small[0], random)).toEqual([]);
});

test('fragment directions depend on randomness', () => {
  const parent = { ...rock(), vx: 45 };
  expect(splitAsteroid(parent, () => 0.2)[0].vx).not.toEqual(splitAsteroid(parent, () => 0.8)[0].vx);
});

test.each([[2, 20, 2], [1, 50, 2], [0, 100, 0]])('hitting tier %s awards %s points and leaves %s fragments', (tier, score, count) => {
  const game = running();
  game.asteroids = [rock(tier)];
  game.bullets = [{ id: 'shot', x: 100, y: 100, vx: 0, vy: 0, radius: 3, life: 1 }];
  const next = tick(game);
  expect(next.score).toBe(score);
  expect(next.asteroids).toHaveLength(count);
  expect(next.bullets).toHaveLength(0);
  expect(game.asteroids).toHaveLength(1);
});

test('a projectile destroys only one overlapping boulder', () => {
  const game = running();
  game.asteroids = [rock(0), rock(0)];
  game.bullets = [{ id: 'shot', x: 100, y: 100, vx: 0, vy: 0, radius: 3, life: 1 }];
  expect(tick(game).score).toBe(100);
  expect(tick(game).asteroids).toHaveLength(1);
});

test('three shield hits deplete it, and the next hit ends the game', () => {
  let game = toggleShield(running());
  for (let hit = 0; hit < 3; hit += 1) {
    game.asteroids = [{ ...rock(), x: game.ship.x, y: game.ship.y }];
    game = tick(game);
    expect(game.shieldRemaining).toBe(2 - hit);
    expect(game.over).toBe(false);
    expect(game.asteroids).toHaveLength(0);
  }
  expect(game.shieldActive).toBe(false);
  expect(toggleShield(game).shieldActive).toBe(false);
  game.asteroids = [{ ...rock(), x: game.ship.x, y: game.ship.y }];
  expect(tick(game).over).toBe(true);
});

test('simultaneous collisions cannot absorb more than the remaining shield charge', () => {
  const game = { ...running(), shieldActive: true, shieldRemaining: 1 };
  game.asteroids = [rock(), rock()].map(asteroid => ({ ...asteroid, x: game.ship.x, y: game.ship.y }));
  expect(tick(game).over).toBe(true);
  expect(tick(game).shieldRemaining).toBe(0);
});

test('a shot-destroyed rock cannot also damage the ship in the same frame', () => {
  const game = running();
  game.asteroids = [{ ...rock(0), x: game.ship.x, y: game.ship.y }];
  game.bullets = [{ id: 'shot', ...game.ship, vx: 0, vy: 0, radius: 3, life: 1 }];
  expect(tick(game).over).toBe(false);
});

test.each([
  ['right', 999, 300, 0, -bounds.width, 0],
  ['left', 1, 300, 180, bounds.width, 0],
  ['bottom', 500, 599, 60, 0, -bounds.height],
  ['top', 500, 1, -60, 0, bounds.height],
  ['corner', 999, 1, -45, -bounds.width, bounds.height],
])('ship preserves its trajectory across the %s boundary', (_edge, x, y, angle, offsetX, offsetY) => {
  const game = running();
  game.ship = { x, y, angle };
  const fly = state => advanceGame(state, { up: true }, bounds, 1 / 30, settings);
  const radians = angle * Math.PI / 180;
  const stepX = Math.cos(radians) * 220 / 30;
  const stepY = Math.sin(radians) * 220 / 30;
  const crossed = fly(game);
  const continued = fly(crossed);
  expect(crossed.ship.angle).toBe(angle);
  expect(crossed.ship.x).toBeCloseTo(x + stepX + offsetX, 9);
  expect(crossed.ship.y).toBeCloseTo(y + stepY + offsetY, 9);
  expect(continued.ship.x - crossed.ship.x).toBeCloseTo(stepX, 9);
  expect(continued.ship.y - crossed.ship.y).toBeCloseTo(stepY, 9);
});

test('shots follow the ship heading', () => {
  const game = running();
  game.ship = { x: 980, y: 300, angle: 0 };
  const next = advanceGame(game, { up: true }, bounds, 1 / 30, settings);
  const shot = fireShot(next).bullets[0];
  expect(shot.vx).toBe(480);
  expect(shot.vy).toBe(0);
});

test('expired effects are removed, and idle or ended games cannot fire', () => {
  const game = running();
  game.bursts = [{ id: 'old', life: 0.001 }];
  expect(tick(game).bursts).toEqual([]);
  expect(fireShot(createGame(bounds)).bullets).toEqual([]);
  expect(fireShot({ ...game, over: true }).bullets).toEqual([]);
});