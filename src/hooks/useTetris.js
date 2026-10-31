import { useEffect, useRef, useState } from 'react';
import { advanceTetris, createTetrisGame, tetrisAction } from './tetrisEngine';

const keyActions = {
  ArrowLeft: 'left', ArrowRight: 'right', ArrowDown: 'softDrop', ArrowUp: 'rotate',
  z: 'counterRotate', x: 'rotate', c: 'hold', Enter: 'hardDrop', ' ': 'pause',
};
const repeatable = new Set(['left', 'right', 'softDrop']);

export function useTetris() {
  const [game, setGame] = useState(createTetrisGame);
  const gameRef = useRef(game);
  const heldRef = useRef(new Map());

  const sendAction = action => {
    if (action === 'start' || action === 'pause') heldRef.current.clear();
    const next = tetrisAction(gameRef.current, action);
    gameRef.current = next;
    setGame(next);
  };

  const pressControl = (action, source) => {
    if (heldRef.current.has(source)) return;
    if (!gameRef.current.started || gameRef.current.over || gameRef.current.paused) return;
    sendAction(action);
    if (repeatable.has(action)) heldRef.current.set(source, { action, next: performance.now() + (action === 'softDrop' ? 45 : 160) });
  };

  const releaseControl = source => { heldRef.current.delete(source); };

  useEffect(() => {
    const dispatch = action => {
      const next = tetrisAction(gameRef.current, action);
      gameRef.current = next;
      setGame(next);
    };
    const keyDown = event => {
      if (event.target instanceof Element && event.target.closest('input, select, textarea, button, a, [contenteditable="true"]')) return;
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      const action = keyActions[key];
      if (!action) return;
      event.preventDefault();
      if (event.repeat) return;
      if (action === 'pause') {
        heldRef.current.clear();
        dispatch(action);
        return;
      }
      const current = gameRef.current;
      if (!current.started || current.over || current.paused) return;
      dispatch(action);
      if (repeatable.has(action)) heldRef.current.set(key, { action, next: performance.now() + (action === 'softDrop' ? 45 : 160) });
    };
    const keyUp = event => {
      const key = event.key.length === 1 ? event.key.toLowerCase() : event.key;
      heldRef.current.delete(key);
    };
    const autoPause = () => {
      heldRef.current.clear();
      const current = gameRef.current;
      if (current.started && !current.over && !current.paused) dispatch('pause');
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
      const delta = previousTime === undefined ? 0 : time - previousTime;
      previousTime = time;
      let next = gameRef.current;
      if (next.started && !next.over && !next.paused) {
        const held = [...heldRef.current.values()];
        const horizontal = held.filter(control => control.action !== 'softDrop').pop();
        for (const control of held) {
          if (control.action !== 'softDrop' && control !== horizontal) continue;
          if (time >= control.next) {
            next = tetrisAction(next, control.action);
            control.next = time + (control.action === 'softDrop' ? 45 : 55);
          }
        }
        next = advanceTetris(next, delta);
        gameRef.current = next;
        setGame(next);
      }
      frame = requestAnimationFrame(animate);
    };
    frame = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(frame);
  }, []);

  return { game, sendAction, pressControl, releaseControl };
}