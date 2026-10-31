import React, { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Pause, Play, RotateCcw, Zap } from 'lucide-react';
import { cellKey, createSnakeGame, DIRECTIONS, FOOD_PER_LEVEL, getStepDelay, MAX_LEVEL, queueTurn, stepSnake } from './snakeEngine';
import './Snake.css';

const CELL_SIZE = 24;
const directionKeys = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
const chooseBounds = (width, height) => ({
  columns: Math.max(18, Math.min(64, Math.round(width / CELL_SIZE))),
  rows: Math.max(14, Math.min(40, Math.round(height / CELL_SIZE))),
});

const Snake = () => {
  const pageRef = useRef(null);
  const arenaRef = useRef(null);
  const boundsRef = useRef({ columns: 40, rows: 28 });
  const initialGameRef = useRef(null);
  if (!initialGameRef.current) initialGameRef.current = createSnakeGame(boundsRef.current);
  const gameRef = useRef(initialGameRef.current);
  const [game, setGame] = useState(initialGameRef.current);
  const [speed, setSpeed] = useState(3);
  const speedRef = useRef(3);
  const [startingLevel, setStartingLevel] = useState(1);
  const levelRef = useRef(1);
  const heldRef = useRef(new Map());
  const elapsedRef = useRef(0);
  const boostedRef = useRef(false);
  const [boosted, setBoosted] = useState(false);

  const publish = next => {
    gameRef.current = next;
    setGame(next);
  };

  const startGame = () => {
    heldRef.current.clear();
    elapsedRef.current = 0;
    publish({ ...createSnakeGame(boundsRef.current, levelRef.current), started: true });
    arenaRef.current.focus();
  };

  const togglePause = () => {
    const current = gameRef.current;
    if (!current.started || current.over) return;
    heldRef.current.clear();
    elapsedRef.current = 0;
    publish({ ...current, paused: !current.paused, turns: [] });
    arenaRef.current.focus();
  };

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const fitPage = () => {
      const top = pageRef.current.getBoundingClientRect().top;
      pageRef.current.style.height = `${Math.max(0, window.innerHeight - top)}px`;
    };
    const fitArena = () => {
      const { width, height } = arenaRef.current.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      const bounds = chooseBounds(width, height);
      boundsRef.current = bounds;
      const current = gameRef.current;
      if (!current.started && (bounds.columns !== current.bounds.columns || bounds.rows !== current.bounds.rows)) {
        const next = createSnakeGame(bounds, levelRef.current);
        gameRef.current = next;
        setGame(next);
      }
    };
    fitPage();
    const headerObserver = new ResizeObserver(fitPage);
    const header = document.querySelector('.header');
    if (header) headerObserver.observe(header);
    const arenaObserver = new ResizeObserver(fitArena);
    arenaObserver.observe(arenaRef.current);
    window.addEventListener('resize', fitPage);
    return () => {
      document.body.style.overflow = previousOverflow;
      headerObserver.disconnect();
      arenaObserver.disconnect();
      window.removeEventListener('resize', fitPage);
    };
  }, []);

  useEffect(() => {
    const keyDown = event => {
      if (event.target instanceof Element && event.target.closest('input, select, textarea, button, a, [contenteditable="true"]')) return;
      const name = directionKeys[event.key];
      if (!name && event.key !== ' ') return;
      event.preventDefault();
      const current = gameRef.current;
      if (!current.started || current.over) return;
      if (event.key === ' ') {
        if (event.repeat) return;
        heldRef.current.clear();
        elapsedRef.current = 0;
        const next = { ...current, paused: !current.paused, turns: [] };
        gameRef.current = next;
        setGame(next);
        return;
      }
      if (current.paused || event.repeat) return;
      heldRef.current.set(event.key, performance.now());
      const next = queueTurn(current, DIRECTIONS[name]);
      gameRef.current = next;
      setGame(next);
    };
    const keyUp = event => { heldRef.current.delete(event.key); };
    const autoPause = () => {
      heldRef.current.clear();
      elapsedRef.current = 0;
      const current = gameRef.current;
      if (current.started && !current.over && !current.paused) {
        const next = { ...current, paused: true, turns: [] };
        gameRef.current = next;
        setGame(next);
      }
    };
    const visibilityChanged = () => { if (document.hidden) autoPause(); };
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', autoPause);
    document.addEventListener('visibilitychange', visibilityChanged);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', autoPause);
      document.removeEventListener('visibilitychange', visibilityChanged);
    };
  }, []);

  useEffect(() => {
    let frame;
    let previousTime;
    const animate = time => {
      const delta = previousTime === undefined ? 0 : Math.min(50, time - previousTime);
      previousTime = time;
      const current = gameRef.current;
      const running = current.started && !current.paused && !current.over;
      const boost = running && [...heldRef.current.values()].some(started => time - started >= 180);
      if (boost !== boostedRef.current) {
        boostedRef.current = boost;
        setBoosted(boost);
      }
      if (running) {
        elapsedRef.current += delta;
        const delay = getStepDelay(speedRef.current, current.level, boost);
        if (elapsedRef.current >= delay) {
          elapsedRef.current %= delay;
          const next = stepSnake(current);
          gameRef.current = next;
          setGame(next);
        }
      } else {
        elapsedRef.current = 0;
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  const controlProps = name => ({
    onPointerDown: event => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      if (!gameRef.current.started || gameRef.current.over) startGame();
      if (gameRef.current.paused) return;
      heldRef.current.set(`pointer-${event.pointerId}`, performance.now());
      publish(queueTurn(gameRef.current, DIRECTIONS[name]));
    },
    onPointerUp: event => { heldRef.current.delete(`pointer-${event.pointerId}`); },
    onPointerCancel: event => { heldRef.current.delete(`pointer-${event.pointerId}`); },
    onLostPointerCapture: event => { heldRef.current.delete(`pointer-${event.pointerId}`); },
    onClick: event => {
      if (event.detail !== 0) return;
      if (!gameRef.current.started || gameRef.current.over) startGame();
      publish(queueTurn(gameRef.current, DIRECTIONS[name]));
      arenaRef.current.focus();
    },
  });

  const changeStartingLevel = event => {
    const level = Number(event.target.value);
    levelRef.current = level;
    setStartingLevel(level);
    if (!gameRef.current.started) publish(createSnakeGame(boundsRef.current, level));
  };

  const head = game.snake[0];
  const tail = game.snake[game.snake.length - 1];
  const bodyPoints = game.snake.map(segment => `${segment.x * CELL_SIZE + 12},${segment.y * CELL_SIZE + 12}`).join(' ');
  const headAngle = Math.atan2(game.direction.y, game.direction.x) * 180 / Math.PI;
  const running = game.started && !game.over;
  const progress = game.score % FOOD_PER_LEVEL;
  const wallKeys = new Set(game.layout.walls.map(cellKey));

  return (
    <section className="snake-game" ref={pageRef} aria-label="Snake game">
      <div className="snake-status">
        <h1>Snake</h1>
        <div className="snake-metrics">
          <span>Food <strong>{game.score}</strong></span>
          <span>Length <strong>{game.snake.length}</strong></span>
          <span className="snake-level">Level <strong>{game.level}</strong>
            <progress aria-label="Progress to next level" max={FOOD_PER_LEVEL} value={game.level === MAX_LEVEL ? FOOD_PER_LEVEL : progress} title={game.level === MAX_LEVEL ? 'Maximum level' : `${FOOD_PER_LEVEL - progress} food until level ${game.level + 1}`} />
          </span>
        </div>
      </div>

      <div className={`snake-arena${boosted ? ' is-boosted' : ''}`} ref={arenaRef} tabIndex={0} aria-label="Snake arena">
        <svg className="snake-scene" viewBox={`0 0 ${game.bounds.columns * CELL_SIZE} ${game.bounds.rows * CELL_SIZE}`} preserveAspectRatio="none" role="img" aria-label={`Snake board, level ${game.level}, ${game.score} food collected`}>
          <defs>
            <pattern id="snake-floor" width="24" height="24" patternUnits="userSpaceOnUse">
              <rect width="24" height="24" fill="#101c21" />
              <path d="M24 0H0V24" fill="none" stroke="#223239" strokeWidth="0.6" />
              <circle cx="12" cy="12" r="0.65" fill="#30434a" />
            </pattern>
            <linearGradient id="snake-wall" x2="0.4" y2="1">
              <stop stopColor="#a7b9bd" />
              <stop offset="0.45" stopColor="#637f88" />
              <stop offset="1" stopColor="#3c535d" />
            </linearGradient>
            <linearGradient id="snake-skin" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={game.bounds.rows * CELL_SIZE}>
              <stop stopColor="#d2f29b" />
              <stop offset="1" stopColor="#72c893" />
            </linearGradient>
          </defs>
          <rect width="100%" height="100%" fill="url(#snake-floor)" />
          {game.layout.rooms.map(room => <rect key={`${room.x}-${room.y}`} className="snake-room-floor" x={room.x * CELL_SIZE} y={room.y * CELL_SIZE} width={room.width * CELL_SIZE} height={room.height * CELL_SIZE} rx="5" />)}
          {game.layout.walls.map(wall => (
            <g key={cellKey(wall)} className="snake-wall" transform={`translate(${wall.x * CELL_SIZE},${wall.y * CELL_SIZE})`}>
              <rect x="0.5" y="0.5" width="23" height="23" rx="2" fill="url(#snake-wall)" stroke="#293e46" />
              {!wallKeys.has(cellKey({ x: wall.x, y: wall.y - 1 })) && <path d="M3 3H21" stroke="#c6d9d9" strokeWidth="1.5" opacity="0.75" />}
              <path d="M4 20H20" stroke="#2b4149" strokeWidth="1.5" />
            </g>
          ))}
          {game.food && <g className="snake-food" transform={`translate(${game.food.x * CELL_SIZE + 12},${game.food.y * CELL_SIZE + 12})`}>
            <circle className="snake-food-ring" r="10.5" />
            <path d="M0 -5C-12 -11 -12 7 -3 9Q0 7 3 9C12 7 12 -11 0 -5Z" fill="#ff8e72" stroke="#ffd8ad" strokeWidth="1.2" />
            <path d="M0 -5Q0 -11 6 -11Q8 -6 0 -5" fill="#a5df86" />
            <path d="M-5 -3Q-7 -1 -6 3" fill="none" stroke="#ffe0bd" strokeWidth="1.5" strokeLinecap="round" />
          </g>}
          <polyline points={bodyPoints} fill="none" stroke="#071c1b" strokeWidth="21" strokeLinecap="round" strokeLinejoin="round" />
          <polyline className="snake-body" points={bodyPoints} fill="none" stroke="url(#snake-skin)" strokeWidth="17" strokeLinecap="round" strokeLinejoin="round" />
          {game.snake.slice(1, -1).map((segment, index) => <ellipse key={index} cx={segment.x * CELL_SIZE + 12} cy={segment.y * CELL_SIZE + 12} rx="3" ry="4" fill="#40775b" opacity="0.35" />)}
          <circle cx={tail.x * CELL_SIZE + 12} cy={tail.y * CELL_SIZE + 12} r="5" fill="#b2de8c" />
          <g className="snake-head" data-x={head.x} data-y={head.y} transform={`translate(${head.x * CELL_SIZE + 12},${head.y * CELL_SIZE + 12}) rotate(${headAngle})`}>
            <path className="snake-tongue" d="M10 0H17M17 0L20 -2M17 0L20 2" fill="none" stroke="#ff8e9b" strokeWidth="1.5" />
            <rect x="-10" y="-9" width="21" height="18" rx="7" fill="#cff5ac" stroke="#42775c" strokeWidth="1.3" />
            <ellipse cx="4" cy="-6" rx="4" ry="3.5" fill="#f7fff0" />
            <ellipse cx="4" cy="6" rx="4" ry="3.5" fill="#f7fff0" />
            <circle cx="5.5" cy="-6" r="1.8" fill="#10292c" />
            <circle cx="5.5" cy="6" r="1.8" fill="#10292c" />
          </g>
          <rect className="snake-boundary" x="1" y="1" width={game.bounds.columns * CELL_SIZE - 2} height={game.bounds.rows * CELL_SIZE - 2} />
        </svg>

        {(!game.started || game.over || game.paused) && (
          <div className="snake-overlay">
            {game.over && <><h2>{game.won ? 'Board Complete' : 'Game Over'}</h2><p>{game.score} food <span aria-hidden="true">/</span> Level {game.level}</p></>}
            {game.paused && !game.over && <h2>Paused</h2>}
            <button type="button" className="snake-start-button" onClick={game.paused && !game.over ? togglePause : startGame}>
              <Play size={18} aria-hidden="true" />{game.paused && !game.over ? 'Resume' : game.over ? 'Play Again' : 'Start Game'}
            </button>
          </div>
        )}
      </div>

      <div className="snake-bottom-bar">
        <div className="snake-controls" role="group" aria-label="Game controls">
          <button type="button" aria-label="Move left" title="Move left; hold to accelerate" {...controlProps('left')}><ArrowLeft aria-hidden="true" /></button>
          <button type="button" aria-label="Move up" title="Move up; hold to accelerate" {...controlProps('up')}><ArrowUp aria-hidden="true" /></button>
          <button type="button" aria-label="Move down" title="Move down; hold to accelerate" {...controlProps('down')}><ArrowDown aria-hidden="true" /></button>
          <button type="button" aria-label="Move right" title="Move right; hold to accelerate" {...controlProps('right')}><ArrowRight aria-hidden="true" /></button>
          <button type="button" className="snake-pause-button" aria-label={running ? game.paused ? 'Resume game' : 'Pause game' : 'Start game'} title="Pause / resume (Space)" aria-pressed={game.paused} onClick={running ? togglePause : startGame}>
            {running && !game.paused ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </button>
          <button type="button" aria-label="Restart game" title="Restart game" onClick={startGame}><RotateCcw aria-hidden="true" /></button>
        </div>
        <div className="snake-settings">
          <span className={`snake-boost-status${boosted ? ' is-active' : ''}`}><Zap size={16} aria-hidden="true" />{boosted ? 'Boost' : 'Cruise'}</span>
          <label htmlFor="snake-speed">Speed <output>{speed}</output><input id="snake-speed" aria-label="Speed" type="range" min="1" max="5" value={speed} onChange={event => { speedRef.current = Number(event.target.value); setSpeed(speedRef.current); }} /></label>
          <label htmlFor="snake-start-level">Start Level <output>{startingLevel}</output><input id="snake-start-level" aria-label="Start Level" type="range" min="1" max={MAX_LEVEL} value={startingLevel} disabled={running} onChange={changeStartingLevel} /></label>
        </div>
      </div>
    </section>
  );
};

export default Snake;