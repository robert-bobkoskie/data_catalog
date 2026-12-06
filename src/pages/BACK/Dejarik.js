import React, { useEffect, useRef, useState } from 'react';
import { ArrowUp, Crosshair, RotateCcw, RotateCw, Shield, Volume2, VolumeX } from 'lucide-react';
import './Dejarik.css';
import collisionSound from '../assets/sounds/Explosion_Blast.wav';
import { advanceGame, createGame, fireShot, spawnAsteroid, toggleShield } from './dejarikEngine';

const Dejarik = () => {
  const pageRef = useRef(null);
  const arenaRef = useRef(null);
  const boundsRef = useRef({ width: 800, height: 500 });
  const controlsRef = useRef({});
  const gameRef = useRef(createGame(boundsRef.current));
  const [game, setGame] = useState(gameRef.current);
  const [settings, setSettings] = useState({ speed: 1, frequency: 6000, impactZone: 3 });
  const settingsRef = useRef(settings);
  const [isMuted, setIsMuted] = useState(false);
  const mutedRef = useRef(false);
  const soundRef = useRef(null);

  const publish = next => {
    gameRef.current = next;
    setGame(next);
  };

  const startGame = () => {
    controlsRef.current = {};
    const next = createGame(boundsRef.current);
    next.started = true;
    next.asteroids = [spawnAsteroid(boundsRef.current, settingsRef.current.speed)];
    publish(next);
  };

  const changeSetting = (name, value) => {
    const next = { ...settingsRef.current, [name]: value };
    settingsRef.current = next;
    setSettings(next);
  };

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const header = document.querySelector('.header');
    const fitPage = () => {
      const top = pageRef.current.getBoundingClientRect().top;
      pageRef.current.style.height = `${Math.max(0, window.innerHeight - top)}px`;
    };
    const fitArena = () => {
      const { width, height } = arenaRef.current.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      const previous = boundsRef.current;
      const next = gameRef.current;
      const scalePosition = object => ({ ...object, x: object.x * width / previous.width, y: object.y * height / previous.height });
      boundsRef.current = { width, height };
      const resized = {
        ...next,
        ship: scalePosition(next.ship),
        asteroids: next.asteroids.map(scalePosition),
        bullets: next.bullets.map(scalePosition),
        bursts: next.bursts.map(scalePosition),
      };
      gameRef.current = resized;
      setGame(resized);
    };
    fitPage();
    const headerObserver = new ResizeObserver(fitPage);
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
    soundRef.current = new Audio(collisionSound);
    let frame;
    let previousTime;
    const animate = time => {
      const delta = previousTime === undefined ? 0 : (time - previousTime) / 1000;
      previousTime = time;
      const previous = gameRef.current;
      const next = advanceGame(previous, controlsRef.current, boundsRef.current, delta, settingsRef.current);
      if (next !== previous) {
        if (next.score > previous.score && !mutedRef.current) {
          soundRef.current.currentTime = 0;
          soundRef.current.play().catch(() => {});
        }
        gameRef.current = next;
        setGame(next);
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => {
      cancelAnimationFrame(frame);
      soundRef.current.pause();
    };
  }, []);

  useEffect(() => {
    const keyControls = { ArrowUp: 'up', ArrowLeft: 'left', ArrowRight: 'right', ' ': 'fire' };
    const keyDown = event => {
      if (event.target instanceof Element && event.target.closest('input, select, textarea, button, a, [contenteditable="true"]')) return;
      if (!keyControls[event.key] && event.key !== 'ArrowDown') return;
      event.preventDefault();
      if (event.key === 'ArrowDown') {
        if (!event.repeat) {
          const next = toggleShield(gameRef.current);
          gameRef.current = next;
          setGame(next);
        }
      } else {
        controlsRef.current[keyControls[event.key]] = true;
      }
    };
    const keyUp = event => {
      if (keyControls[event.key]) controlsRef.current[keyControls[event.key]] = false;
    };
    const releaseControls = () => { controlsRef.current = {}; };
    window.addEventListener('keydown', keyDown);
    window.addEventListener('keyup', keyUp);
    window.addEventListener('blur', releaseControls);
    document.addEventListener('visibilitychange', releaseControls);
    return () => {
      window.removeEventListener('keydown', keyDown);
      window.removeEventListener('keyup', keyUp);
      window.removeEventListener('blur', releaseControls);
      document.removeEventListener('visibilitychange', releaseControls);
    };
  }, []);

  const holdControl = control => ({
    onPointerDown: event => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      if (!gameRef.current.started || gameRef.current.over) startGame();
      controlsRef.current[control] = true;
      if (control === 'fire') publish(fireShot(gameRef.current));
    },
    onPointerUp: () => { controlsRef.current[control] = false; },
    onPointerCancel: () => { controlsRef.current[control] = false; },
    onLostPointerCapture: () => { controlsRef.current[control] = false; },
    onClick: event => {
      if (event.detail !== 0) return;
      if (!gameRef.current.started || gameRef.current.over) startGame();
      if (control === 'fire') publish(fireShot(gameRef.current));
      else publish(advanceGame(gameRef.current, { [control]: true }, boundsRef.current, 1 / 30, settingsRef.current));
    },
  });

  return (
    <section className="dejarik-page" ref={pageRef} aria-label="Dejarik game">
      <div className="dejarik-status">
        <h1>Dejarik</h1>
        <div className="dejarik-score">Score <strong>{game.score}</strong></div>
        <div className={`dejarik-shield-status${game.shieldActive ? ' is-active' : ''}`}>
          <Shield size={16} aria-hidden="true" />
          <span>Shield <strong>{game.shieldRemaining}/3</strong> <span className="dejarik-shield-state">{game.shieldRemaining === 0 ? 'Empty' : game.shieldActive ? 'On' : 'Off'}</span></span>
        </div>
      </div>

      <div className="dejarik-matrix" ref={arenaRef} tabIndex={0} aria-label="Asteroid arena">
        <div className="dejarik-ship" style={{ left: game.ship.x, top: game.ship.y }}>
          <div className="dejarik-triangle" style={{ transform: `rotate(${game.ship.angle}deg)` }} />
          {game.shieldActive && <>
            <div className="dejarik-shield" />
            <span className="dejarik-shield-count">{game.shieldRemaining}</span>
          </>}
        </div>
        {game.bullets.map(bullet => <div key={bullet.id} className="dejarik-projectile" style={{ left: bullet.x, top: bullet.y }} />)}
        {game.asteroids.map(asteroid => (
          <div key={asteroid.id} className={`dejarik-asteroid dejarik-asteroid-${asteroid.tier}`} data-tier={asteroid.tier}
            style={{ left: asteroid.x, top: asteroid.y, width: asteroid.radius * 2, height: asteroid.radius * 2, transform: `translate(-50%, -50%) rotate(${asteroid.rotation}deg)` }}>
            <div className="dejarik-rock" style={{ clipPath: `polygon(${asteroid.outline})` }} />
          </div>
        ))}
        {game.bursts.map(burst => <div key={burst.id} className="dejarik-glow"
          style={{ left: burst.x, top: burst.y, width: burst.radius * 2, height: burst.radius * 2 }} />)}
        {(!game.started || game.over) && (
          <div className="dejarik-overlay">
            {game.over && <><h2>Game Over</h2><div className="dejarik-overlay-score">Score: {game.score}</div></>}
            <button className="dejarik-start-button" onClick={() => { startGame(); arenaRef.current.focus(); }}>
              {game.over ? 'Play Again' : 'Start Game'}
            </button>
          </div>
        )}
      </div>

      <div className="dejarik-bottom-bar">
        <div className="dejarik-controls" role="group" aria-label="Game controls">
          <button type="button" title="Rotate left (Left Arrow)" aria-label="Rotate left" {...holdControl('left')}><RotateCcw aria-hidden="true" /></button>
          <button type="button" title="Move forward (Up Arrow)" aria-label="Move forward" {...holdControl('up')}><ArrowUp aria-hidden="true" /></button>
          <button type="button" title="Rotate right (Right Arrow)" aria-label="Rotate right" {...holdControl('right')}><RotateCw aria-hidden="true" /></button>
          <button type="button" className="dejarik-fire" title="Fire (Space)" aria-label="Fire" {...holdControl('fire')}><Crosshair aria-hidden="true" /></button>
          <button type="button" title="Toggle shield (Down Arrow)" aria-label="Toggle shield" aria-pressed={game.shieldActive}
            disabled={!game.started || game.over || game.shieldRemaining === 0} onClick={() => { publish(toggleShield(gameRef.current)); arenaRef.current.focus(); }}><Shield aria-hidden="true" /></button>
        </div>
        <div className="dejarik-settings">
          <label>Speed<input type="range" min="0.5" max="3" step="0.1" value={settings.speed} onChange={event => changeSetting('speed', Number(event.target.value))} /></label>
          <label>Frequency<input type="range" min="500" max="6000" step="100" value={6500 - settings.frequency} onChange={event => changeSetting('frequency', 6500 - Number(event.target.value))} /></label>
          <label>Impact Zone<input type="range" min="1" max="20" value={settings.impactZone} onChange={event => changeSetting('impactZone', Number(event.target.value))} /></label>
          <button type="button" className="dejarik-mute-btn" title={isMuted ? 'Unmute sound' : 'Mute sound'} aria-label={isMuted ? 'Unmute sound' : 'Mute sound'} aria-pressed={isMuted}
            onClick={() => { mutedRef.current = !mutedRef.current; setIsMuted(mutedRef.current); }}>
            {isMuted ? <VolumeX aria-hidden="true" /> : <Volume2 aria-hidden="true" />}
          </button>
        </div>
      </div>
    </section>
  );
};

export default Dejarik;