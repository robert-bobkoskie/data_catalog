import React, { useEffect, useRef } from 'react';
import { ArrowDown, ArrowDownToLine, ArrowLeft, ArrowLeftRight, ArrowRight, Pause, Play, RotateCcw, RotateCw, RefreshCw } from 'lucide-react';
import Board from '../components/Board';
import UpcomingBlocks from '../components/UpcomingBlocks';
import { useTetris } from '../hooks/useTetris';
import { getGhost, getPieceCells } from '../hooks/tetrisEngine';
import './Tetris.css';

function Tetris() {
  const { game, sendAction, pressControl, releaseControl } = useTetris();
  const pageRef = useRef(null);
  const stageRef = useRef(null);
  const arenaRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const fitPage = () => {
      const top = pageRef.current.getBoundingClientRect().top;
      pageRef.current.style.height = `${Math.max(0, window.innerHeight - top)}px`;
    };
    const fitBoard = () => {
      const bounds = stageRef.current.getBoundingClientRect();
      const style = getComputedStyle(stageRef.current);
      const width = bounds.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
      const height = bounds.height - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
      const side = parseFloat(style.getPropertyValue('--tetris-side'));
      const gap = parseFloat(style.columnGap);
      const cell = Math.max(4, Math.min((height - 2) / 20, (width - side * 2 - gap * 2 - 2) / 10));
      stageRef.current.style.setProperty('--tetris-cell', `${cell}px`);
    };
    fitPage();
    const headerObserver = new ResizeObserver(fitPage);
    const header = document.querySelector('.header');
    if (header) headerObserver.observe(header);
    const boardObserver = new ResizeObserver(fitBoard);
    boardObserver.observe(stageRef.current);
    window.addEventListener('resize', fitPage);
    return () => {
      document.body.style.overflow = previousOverflow;
      headerObserver.disconnect();
      boardObserver.disconnect();
      window.removeEventListener('resize', fitPage);
    };
  }, []);

  const command = action => {
    sendAction(action);
    arenaRef.current.focus();
  };
  const controlProps = action => ({
    onPointerDown: event => {
      event.preventDefault();
      event.currentTarget.setPointerCapture(event.pointerId);
      pressControl(action, `pointer-${event.pointerId}`);
      arenaRef.current.focus();
    },
    onPointerUp: event => releaseControl(`pointer-${event.pointerId}`),
    onPointerCancel: event => releaseControl(`pointer-${event.pointerId}`),
    onLostPointerCapture: event => releaseControl(`pointer-${event.pointerId}`),
    onClick: event => { if (event.detail === 0) command(action); },
  });

  const running = game.started && !game.over;
  const disabled = !running || game.paused;
  const board = game.board.map(row => [...row]);
  if (game.started) {
    getPieceCells(getGhost(game)).forEach(cell => {
      if (cell.row >= 0 && cell.row < 20 && board[cell.row][cell.column] === 'Empty') board[cell.row][cell.column] = `Ghost ${cell.type}`;
    });
    getPieceCells(game.active).forEach(cell => {
      if (cell.row >= 0 && cell.row < 20) board[cell.row][cell.column] = `Active ${cell.type}`;
    });
  }

  return (
    <section className="tetris" ref={pageRef} aria-label="Tetris game">
      <div className="tetris-status">
        <h1>Tetris</h1>
        <div className="tetris-metrics">
          <span>Score <strong>{game.score}</strong></span>
          <span>Lines <strong>{game.lines}</strong></span>
          <span className="tetris-level">Level <strong>{game.level}</strong><progress aria-label="Progress to next level" max="10" value={game.level === 20 ? 10 : game.lines % 10} /></span>
        </div>
      </div>

      <div className="tetris-stage" ref={stageRef}>
        <aside className={`tetris-side tetris-hold${game.holdUsed ? ' is-used' : ''}`} aria-label="Held piece">
          <h2>Hold</h2>
          <div className="tetris-hold-slot">
            {game.held ? <UpcomingBlocks upcomingBlocks={[game.held]} /> : <span className="tetris-empty-hold" aria-label="No held piece">--</span>}
          </div>
        </aside>

        <div className="tetris-board-wrapper" ref={arenaRef} tabIndex={0} aria-label="Tetris arena">
          <Board currentBoard={board} />
          {game.clearedRows.map(row => <div key={`${game.clearSerial}-${row}`} className="tetris-line-flash" style={{ top: `${row * 5}%` }} />)}
          {(!game.started || game.over || game.paused) && (
            <div className="tetris-overlay">
              {(game.over || game.paused) && <h2>{game.over ? 'Game Over' : 'Paused'}</h2>}
              {game.over && <p>Score: {game.score}</p>}
              <button type="button" className="tetris-start-button" onClick={() => command(game.paused && !game.over ? 'pause' : 'start')}>
                <Play size={16} aria-hidden="true" />{game.over ? 'Play Again' : game.paused ? 'Resume' : 'Start Game'}
              </button>
            </div>
          )}
        </div>

        <aside className="tetris-side tetris-next" aria-label="Next pieces">
          <h2>Next</h2>
          <UpcomingBlocks upcomingBlocks={game.queue.slice(0, 3)} />
        </aside>
      </div>

      <div className="tetris-bottom-bar">
        <div className="tetris-controls" role="group" aria-label="Movement controls">
          <button type="button" aria-label="Move left" title="Move left (Left Arrow); hold to repeat" disabled={disabled} {...controlProps('left')}><ArrowLeft aria-hidden="true" /></button>
          <button type="button" aria-label="Move right" title="Move right (Right Arrow); hold to repeat" disabled={disabled} {...controlProps('right')}><ArrowRight aria-hidden="true" /></button>
          <button type="button" aria-label="Rotate counterclockwise" title="Rotate counterclockwise (Z)" disabled={disabled} onClick={() => command('counterRotate')}><RotateCcw aria-hidden="true" /></button>
          <button type="button" aria-label="Rotate clockwise" title="Rotate clockwise (Up Arrow / X)" disabled={disabled} onClick={() => command('rotate')}><RotateCw aria-hidden="true" /></button>
          <button type="button" aria-label="Soft drop" title="Soft drop (Down Arrow); hold to accelerate" disabled={disabled} {...controlProps('softDrop')}><ArrowDown aria-hidden="true" /></button>
        </div>
        <div className="tetris-controls tetris-actions" role="group" aria-label="Game actions">
          <button type="button" className="tetris-drop-button" aria-label="Hard drop" title="Hard drop (Enter)" disabled={disabled} onClick={() => command('hardDrop')}><ArrowDownToLine aria-hidden="true" /></button>
          <button type="button" aria-label="Hold piece" title="Hold / swap piece (C)" disabled={disabled || game.holdUsed} onClick={() => command('hold')}><ArrowLeftRight aria-hidden="true" /></button>
          <button type="button" aria-label={running ? game.paused ? 'Resume game' : 'Pause game' : 'Start game'} title="Pause / resume (Space)" aria-pressed={game.paused} onClick={() => command(running ? 'pause' : 'start')}>
            {running && !game.paused ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
          </button>
          <button type="button" aria-label="Restart game" title="Restart game" onClick={() => command('start')}><RefreshCw aria-hidden="true" /></button>
        </div>
      </div>
    </section>
  );
}

export default Tetris;