import SAT from 'sat';

const radii = [12, 24, 42];
const points = [100, 50, 20];
let nextId = 0;

const wrapPosition = (position, span) => position - Math.floor(position / span) * span;

const overlaps = (first, second) => SAT.testCircleCircle(
  new SAT.Circle(new SAT.Vector(first.x, first.y), first.radius),
  new SAT.Circle(new SAT.Vector(second.x, second.y), second.radius)
);

export const createGame = ({ width, height }) => ({
  ship: { x: width / 2, y: height / 2, angle: -90 },
  asteroids: [],
  bullets: [],
  bursts: [],
  score: 0,
  shieldRemaining: 3,
  shieldActive: false,
  started: false,
  over: false,
  spawnElapsed: 0,
  shotCooldown: 0,
});

const createAsteroid = (x, y, tier, angle, speed, random) => ({
  id: ++nextId,
  x,
  y,
  tier,
  radius: radii[tier],
  vx: Math.cos(angle) * speed,
  vy: Math.sin(angle) * speed,
  rotation: random() * 360,
  spin: (random() - 0.5) * 90,
  outline: Array.from({ length: 10 }, (_, index) => {
    const vertexAngle = index * Math.PI / 5;
    const radius = 37 + random() * 11;
    return `${50 + Math.cos(vertexAngle) * radius}% ${50 + Math.sin(vertexAngle) * radius}%`;
  }).join(', '),
});

export const spawnAsteroid = ({ width, height }, speed, random = Math.random) => {
  const side = Math.floor(random() * 4);
  const position = random();
  const radius = radii[2];
  const x = side === 0 ? radius : side === 1 ? width - radius : radius + position * (width - radius * 2);
  const y = side === 2 ? radius : side === 3 ? height - radius : radius + position * (height - radius * 2);
  const angle = Math.atan2(height / 2 - y, width / 2 - x) + (random() - 0.5) * 0.8;
  return createAsteroid(x, y, 2, angle, speed * 45, random);
};

export const splitAsteroid = (asteroid, random = Math.random) => {
  if (asteroid.tier === 0) return [];
  const tier = asteroid.tier - 1;
  const baseAngle = random() * Math.PI * 2;
  return [0, 1].map(index => {
    const angle = baseAngle + index * Math.PI + (random() - 0.5) * 0.6;
    const offset = radii[tier] + 3;
    const speed = Math.hypot(asteroid.vx, asteroid.vy) * (1.15 + random() * 0.35);
    return createAsteroid(
      asteroid.x + Math.cos(angle) * offset,
      asteroid.y + Math.sin(angle) * offset,
      tier, angle, speed, random
    );
  });
};

export const fireShot = game => {
  if (!game.started || game.over || game.shotCooldown > 0) return game;
  const angle = game.ship.angle * Math.PI / 180;
  return {
    ...game,
    shotCooldown: 0.18,
    bullets: [...game.bullets, {
      id: ++nextId,
      x: game.ship.x + Math.cos(angle) * 20,
      y: game.ship.y + Math.sin(angle) * 20,
      vx: Math.cos(angle) * 480,
      vy: Math.sin(angle) * 480,
      radius: 3,
      life: 1.8,
    }],
  };
};

export const toggleShield = game => game.started && !game.over && game.shieldRemaining > 0
  ? { ...game, shieldActive: !game.shieldActive } : game;

export const advanceGame = (previous, controls, bounds, seconds, settings, random = Math.random) => {
  if (!previous.started || previous.over) return previous;
  const delta = Math.min(seconds, 1 / 30);
  let game = { ...previous, shotCooldown: Math.max(0, previous.shotCooldown - delta) };
  const angle = game.ship.angle + ((controls.right ? 1 : 0) - (controls.left ? 1 : 0)) * 210 * delta;
  const radians = angle * Math.PI / 180;
  game.ship = {
    angle,
    x: wrapPosition(game.ship.x + (controls.up ? Math.cos(radians) * 220 * delta : 0), bounds.width),
    y: wrapPosition(game.ship.y + (controls.up ? Math.sin(radians) * 220 * delta : 0), bounds.height),
  };
  if (controls.fire) game = fireShot(game);
  game.bursts = game.bursts.map(burst => ({ ...burst, life: burst.life - delta })).filter(burst => burst.life > 0);
  game.bullets = game.bullets.map(bullet => ({
    ...bullet, x: bullet.x + bullet.vx * delta, y: bullet.y + bullet.vy * delta, life: bullet.life - delta,
  })).filter(bullet => bullet.life > 0 && bullet.x >= 0 && bullet.x <= bounds.width && bullet.y >= 0 && bullet.y <= bounds.height);
  const asteroids = game.asteroids.map(asteroid => {
    let x = asteroid.x + asteroid.vx * delta;
    let y = asteroid.y + asteroid.vy * delta;
    if (x < -asteroid.radius) x = bounds.width + asteroid.radius;
    if (x > bounds.width + asteroid.radius) x = -asteroid.radius;
    if (y < -asteroid.radius) y = bounds.height + asteroid.radius;
    if (y > bounds.height + asteroid.radius) y = -asteroid.radius;
    return { ...asteroid, x, y, rotation: asteroid.rotation + asteroid.spin * delta };
  });
  const destroyed = new Set();
  const fragments = [];
  game.bullets = game.bullets.filter(bullet => {
    const target = asteroids.find(asteroid => !destroyed.has(asteroid.id) && overlaps(bullet, asteroid));
    if (!target) return true;
    destroyed.add(target.id);
    fragments.push(...splitAsteroid(target, random));
    game.score += points[target.tier];
    game.bursts.push({ id: ++nextId, x: target.x, y: target.y, radius: target.radius, life: 0.45 });
    return false;
  });
  const ship = { ...game.ship, radius: settings.impactZone * 4 };
  game.asteroids = asteroids.filter(asteroid => {
    if (destroyed.has(asteroid.id)) return false;
    if (!overlaps(ship, asteroid)) return true;
    if (game.shieldActive && game.shieldRemaining > 0) {
      game.shieldRemaining -= 1;
      game.shieldActive = game.shieldRemaining > 0;
      game.bursts.push({ id: ++nextId, x: asteroid.x, y: asteroid.y, radius: asteroid.radius, life: 0.45 });
      return false;
    }
    game.over = true;
    return true;
  }).concat(fragments);
  game.spawnElapsed += delta;
  if (game.spawnElapsed >= settings.frequency / 1000 && game.asteroids.length < 24 && !game.over) {
    game.asteroids.push(spawnAsteroid(bounds, settings.speed, random));
    game.spawnElapsed = 0;
  }
  return game;
};