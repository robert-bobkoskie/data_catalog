/* ConwaysGameLife.js */

import React, { useState, useEffect, useRef } from 'react';
import { Eraser, Hand, Maximize, Pause, Pencil, Play, RotateCcw, StepForward, Trash2, ZoomIn, ZoomOut } from 'lucide-react';
import { advanceGrid, countLiving, paintStroke } from './conwayEngine';
import './ConwaysGameLife.css';

// Utility functions to create the grid and patterns
export const createEmptyGrid = (rows, cols) => {
  return Array.from({ length: rows }, () => Array(cols).fill(false));
};

const createAnts = () => {
  const newGrid = createEmptyGrid(42, 42);
  const antsPattern = [
    [2, 4], [2, 5], [2, 9], [2, 10], [2, 14], [2, 15], [2, 19], [2, 20], [2, 24], [2, 25], [2, 29], [2, 30], [2, 34], [2, 35], [2, 39], [2, 40],
    [3, 2], [3, 3], [3, 7], [3, 8], [3, 12], [3, 13], [3, 17], [3, 18], [3, 22], [3, 23], [3, 27], [3, 28], [3, 32], [3, 33], [3, 37], [3, 38],
    [4, 2], [4, 3], [4, 7], [4, 8], [4, 12], [4, 13], [4, 17], [4, 18], [4, 22], [4, 23], [4, 27], [4, 28], [4, 32], [4, 33], [4, 37], [4, 38],
    [5, 4], [5, 5], [5, 9], [5, 10], [5, 14], [5, 15], [5, 19], [5, 20], [5, 24], [5, 25], [5, 29], [5, 30], [5, 34], [5, 35], [5, 39], [5, 40],

    [8, 2], [8, 3], [8, 7], [8, 8], [8, 12], [8, 13], [8, 17], [8, 18], [8, 22], [8, 23], [8, 27], [8, 28], [8, 32], [8, 33], [8, 37], [8, 38],
    [9, 4], [9, 5], [9, 9], [9, 10], [9, 14], [9, 15], [9, 19], [9, 20], [9, 24], [9, 25], [9, 29], [9, 30], [9, 34], [9, 35], [9, 39], [9, 40],
    [10, 4], [10, 5], [10, 9], [10, 10], [10, 14], [10, 15], [10, 19], [10, 20], [10, 24], [10, 25], [10, 29], [10, 30], [10, 34], [10, 35], [10, 39], [10, 40],
    [11, 2], [11, 3], [11, 7], [11, 8], [11, 12], [11, 13], [11, 17], [11, 18], [11, 22], [11, 23], [11, 27], [11, 28], [11, 32], [11, 33], [11, 37], [11, 38],

    [14, 4], [14, 5], [14, 9], [14, 10], [14, 14], [14, 15], [14, 19], [14, 20], [14, 24], [14, 25], [14, 29], [14, 30], [14, 34], [14, 35], [14, 39], [14, 40],
    [15, 2], [15, 3], [15, 7], [15, 8], [15, 12], [15, 13], [15, 17], [15, 18], [15, 22], [15, 23], [15, 27], [15, 28], [15, 32], [15, 33], [15, 37], [15, 38],
    [16, 2], [16, 3], [16, 7], [16, 8], [16, 12], [16, 13], [16, 17], [16, 18], [16, 22], [16, 23], [16, 27], [16, 28], [16, 32], [16, 33], [16, 37], [16, 38],
    [17, 4], [17, 5], [17, 9], [17, 10], [17, 14], [17, 15], [17, 19], [17, 20], [17, 24], [17, 25], [17, 29], [17, 30], [17, 34], [17, 35], [17, 39], [17, 40],

    [20, 2], [20, 3], [20, 7], [20, 8], [20, 12], [20, 13], [20, 17], [20, 18], [20, 22], [20, 23], [20, 27], [20, 28], [20, 32], [20, 33], [20, 37], [20, 38],
    [21, 4], [21, 5], [21, 9], [21, 10], [21, 14], [21, 15], [21, 19], [21, 20], [21, 24], [21, 25], [21, 29], [21, 30], [21, 34], [21, 35], [21, 39], [21, 40],
    [22, 4], [22, 5], [22, 9], [22, 10], [22, 14], [22, 15], [22, 19], [22, 20], [22, 24], [22, 25], [22, 29], [22, 30], [22, 34], [22, 35], [22, 39], [22, 40],
    [23, 2], [23, 3], [23, 7], [23, 8], [23, 12], [23, 13], [23, 17], [23, 18], [23, 22], [23, 23], [23, 27], [23, 28], [23, 32], [23, 33], [23, 37], [23, 38],
  ];
  antsPattern.forEach(([row, col]) => {
    newGrid[row][col] = true;
  });
  return newGrid;
};

const createBeacon = () => {
  const newGrid = createEmptyGrid(10, 10);
  newGrid[1][1] = true;
  newGrid[1][2] = true;
  newGrid[2][1] = true;
  newGrid[2][2] = true;
  newGrid[3][3] = true;
  newGrid[3][4] = true;
  newGrid[4][3] = true;
  newGrid[4][4] = true;
  return newGrid;
};

const createPulsar = () => {
  const newGrid = createEmptyGrid(20, 20);
  const pulsarPattern = [
    [2, 4], [2, 5], [2, 6], [2, 10], [2, 11], [2, 12],
    [7, 4], [7, 5], [7, 6], [7, 10], [7, 11], [7, 12],
    [9, 4], [9, 5], [9, 6], [9, 10], [9, 11], [9, 12],
    [14, 4], [14, 5], [14, 6], [14, 10], [14, 11], [14, 12],
    [4, 2], [5, 2], [6, 2], [10, 2], [11, 2], [12, 2],
    [4, 7], [5, 7], [6, 7], [10, 7], [11, 7], [12, 7],
    [4, 9], [5, 9], [6, 9], [10, 9], [11, 9], [12, 9],
    [4, 14], [5, 14], [6, 14], [10, 14], [11, 14], [12, 14]
  ];
  pulsarPattern.forEach(([row, col]) => {
    newGrid[row][col] = true;
  });
  return newGrid;
};

const createGosper = () => {
  const newGrid = createEmptyGrid(40, 40);
  const gosperPattern = [
    [1, 25], [2, 23], [2, 25], [3, 13], [3, 14], [3, 21], [3, 22], [3, 35], [3, 36],
    [4, 12], [4, 16], [4, 21], [4, 22], [4, 35], [4, 36], [5, 1], [5, 2], [5, 11],
    [5, 17], [5, 21], [5, 22], [6, 1], [6, 2], [6, 11], [6, 15], [6, 17], [6, 18],
    [6, 23], [6, 25], [7, 11], [7, 17], [7, 25], [8, 12], [8, 16], [9, 13], [9, 14]
  ];
  gosperPattern.forEach(([row, col]) => {
    newGrid[row][col] = true;
  });
  return newGrid;
};

const createPentaDecathlon = () => {
  const newGrid = createEmptyGrid(20, 20);
  const pentaDecathlonPattern = [
    [3, 10], [4, 10], [5, 9], [5, 11], [6, 10], [7, 10],
    [8, 10], [9, 10], [10, 9], [10, 11], [11, 10], [12, 10]
  ];
  pentaDecathlonPattern.forEach(([row, col]) => {
    newGrid[row][col] = true;
  });
  return newGrid;
};

const createNova = () => {
  const newGrid = createEmptyGrid(40, 40);
  const pattern = [
    [13, 8], [13, 9],
    [14, 9],
    [15, 9], [15, 10], [15, 11],
    [16, 10]
  ];
  pattern.forEach(([row, col]) => {
    newGrid[row][col] = true;
  });
  return newGrid;
};

const createStar = () => {
  const newGrid = createEmptyGrid(20, 20);
  const pattern = [
    [3, 7], [3, 12],
    [4, 7], [4, 8], [4, 9], [4, 10], [4, 11], [4, 12],
    [5, 7], [5, 12],
    [9, 7], [9, 8], [9, 9], [9, 10], [9, 11], [9, 12],
    [10, 6], [10, 13],
    [11, 5], [11, 14],
    [12, 6], [12, 13],
    [13, 7], [13, 8], [13, 9], [13, 10], [13, 11], [13, 12]
  ];
  pattern.forEach(([row, col]) => {
    newGrid[row][col] = true;
  });
  return newGrid;
};

const createPatternE = () => {
  const newGrid = createEmptyGrid(15, 15);
  const pattern = [
    [2, 4], [2, 5],
    [3, 5], [3, 6], [3, 7],
    [4, 3], [4, 8],
    [5, 2], [5, 4], [5, 5], [5, 6], [5, 7], [5, 9],
    [6, 2], [6, 4], [6, 9], [6, 12],
    [7, 1], [7, 2], [7, 4], [7, 5], [7, 6], [7, 9], [7, 11], [7, 13],
    [8, 2], [8, 4], [8, 9], [8, 12],
    [9, 2], [9, 4], [9, 5], [9, 6], [9, 7], [9, 9],
    [10, 3], [10, 8],
    [11, 5], [11, 6], [11, 7],
    [12, 4], [12, 5]
  ];
  pattern.forEach(([row, col]) => {
    newGrid[row][col] = true;
  });
  return newGrid;
};

export const PATTERNS = {
  'pattern-e': { label: '\u03b5', create: createPatternE },
  beacon: { label: 'Beacon', create: createBeacon },
  pulsar: { label: 'Pulsar', create: createPulsar },
  face: { label: 'Face', create: createStar },
  'penta-decathlon': { label: 'Penta-decathlon', create: createPentaDecathlon },
  nova: { label: 'Nova', create: createNova },
  gosper: { label: 'Gosper Glider Gun', create: createGosper },
  ants: { label: 'Ants', create: createAnts },
};

const ConwaysGameLife = () => {
  const [simulation, setSimulation] = useState(() => ({ grid: createPatternE(), generation: 0 }));
  const simulationRef = useRef(simulation);
  const initialRef = useRef(simulation.grid);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState('');
  const [speed, setSpeed] = useState(400);
  const [pattern, setPattern] = useState('pattern-e');
  const [sizeInput, setSizeInput] = useState('15');
  const [mode, setMode] = useState('draw');
  const [zoom, setZoom] = useState(1);
  const [viewport, setViewport] = useState({ width: 600, height: 500 });
  const [cursor, setCursor] = useState({ row: 0, column: 0 });
  const pageRef = useRef(null);
  const viewportRef = useRef(null);
  const svgRef = useRef(null);
  const gestureRef = useRef(null);
  const grid = simulation.grid;
  const rows = grid.length;
  const cols = grid[0].length;
  const fitCellSize = Math.max(0.5, Math.min((viewport.width - 16) / cols, (viewport.height - 16) / rows));
  const cellSize = fitCellSize * zoom;
  const borderSize = Math.max(cellSize * 0.1, 1);
  const boardWidth = cols * cellSize;
  const boardHeight = rows * cellSize;
  const living = countLiving(grid);

  const publish = next => {
    simulationRef.current = next;
    setSimulation(next);
  };

  const fitView = () => {
    setZoom(1);
    viewportRef.current.scrollTo(0, 0);
  };

  const loadGrid = (next, name) => {
    setRunning(false);
    gestureRef.current = null;
    initialRef.current = next;
    publish({ grid: next, generation: 0 });
    setPattern(name);
    setSizeInput(String(next.length));
    setError('');
    setCursor({ row: 0, column: 0 });
    fitView();
  };

  const step = () => {
    setRunning(false);
    const current = simulationRef.current;
    publish({ grid: advanceGrid(current.grid), generation: current.generation + 1 });
  };

  const reset = () => {
    setRunning(false);
    gestureRef.current = null;
    publish({ grid: initialRef.current, generation: 0 });
  };

  const clear = () => {
    setRunning(false);
    gestureRef.current = null;
    publish({ grid: createEmptyGrid(rows, cols), generation: 0 });
  };

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    viewportRef.current.focus({ preventScroll: true });
    const fitPage = () => {
      const top = pageRef.current.getBoundingClientRect().top;
      pageRef.current.style.height = `${Math.max(0, window.innerHeight - top)}px`;
    };
    const measureViewport = () => {
      const element = viewportRef.current;
      setViewport({ width: element.clientWidth, height: element.clientHeight });
    };
    fitPage();
    const headerObserver = new ResizeObserver(fitPage);
    const header = document.querySelector('.header');
    if (header) headerObserver.observe(header);
    const viewportObserver = new ResizeObserver(measureViewport);
    viewportObserver.observe(viewportRef.current);
    window.addEventListener('resize', fitPage);
    return () => {
      document.body.style.overflow = previousOverflow;
      headerObserver.disconnect();
      viewportObserver.disconnect();
      window.removeEventListener('resize', fitPage);
    };
  }, []);

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => {
      const current = simulationRef.current;
      const next = { grid: advanceGrid(current.grid), generation: current.generation + 1 };
      simulationRef.current = next;
      setSimulation(next);
    }, 550 - speed);
    return () => clearInterval(interval);
  }, [running, speed]);

  useEffect(() => {
    const pause = () => { setRunning(false); gestureRef.current = null; };
    const toggleWithSpace = event => {
      if (event.key !== ' ' || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.isComposing) return;
      if (event.target.closest('input, textarea, select, button, a, [contenteditable="true"]')) return;
      event.preventDefault();
      if (!event.repeat) setRunning(current => !current);
    };
    const visibilityChanged = () => { if (document.hidden) pause(); };
    window.addEventListener('blur', pause);
    window.addEventListener('keydown', toggleWithSpace);
    document.addEventListener('visibilitychange', visibilityChanged);
    return () => {
      window.removeEventListener('blur', pause);
      window.removeEventListener('keydown', toggleWithSpace);
      document.removeEventListener('visibilitychange', visibilityChanged);
    };
  }, []);

  const commitSize = () => {
    const size = Number(sizeInput);
    if (!Number.isInteger(size) || size < 1 || size > 199) {
      setError('Grid size must be a whole number from 1 to 199.');
      return;
    }
    setError('');
    if (size !== rows) loadGrid(createEmptyGrid(size, size), 'custom');
  };

  const changeZoom = factor => {
    const element = viewportRef.current;
    const centerX = (element.scrollLeft + element.clientWidth / 2) / element.scrollWidth;
    const centerY = (element.scrollTop + element.clientHeight / 2) / element.scrollHeight;
    setZoom(current => Math.max(1, Math.min(32, current * factor)));
    requestAnimationFrame(() => {
      element.scrollLeft = centerX * element.scrollWidth - element.clientWidth / 2;
      element.scrollTop = centerY * element.scrollHeight - element.clientHeight / 2;
    });
  };

  const cellAt = event => {
    const rect = svgRef.current.getBoundingClientRect();
    const column = Math.floor((event.clientX - rect.left) / rect.width * cols);
    const row = Math.floor((event.clientY - rect.top) / rect.height * rows);
    return row >= 0 && row < rows && column >= 0 && column < cols ? { row, column } : null;
  };

  const strokeValue = cell => mode !== 'erase' && !simulationRef.current.grid[cell.row][cell.column];

  const paint = (start, end, alive) => {
    if (!end) return;
    const current = simulationRef.current;
    publish({ ...current, grid: paintStroke(current.grid, start, end, alive) });
    setCursor(end);
  };

  const pointerDown = event => {
    if (!event.isPrimary || event.button !== 0) return;
    event.preventDefault();
    viewportRef.current.focus({ preventScroll: true });
    event.currentTarget.setPointerCapture(event.pointerId);
    if (mode === 'pan') {
      gestureRef.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, left: viewportRef.current.scrollLeft, top: viewportRef.current.scrollTop };
      return;
    }
    const cell = cellAt(event);
    setRunning(false);
    const alive = cell ? strokeValue(cell) : null;
    gestureRef.current = { pointerId: event.pointerId, cell, alive };
    paint(cell, cell, alive);
  };

  const pointerMove = event => {
    const gesture = gestureRef.current;
    if (!gesture || gesture.pointerId !== event.pointerId) return;
    if (mode === 'pan') {
      viewportRef.current.scrollLeft = gesture.left + gesture.x - event.clientX;
      viewportRef.current.scrollTop = gesture.top + gesture.y - event.clientY;
      return;
    }
    const cell = cellAt(event);
    if (cell && gesture.alive === null) gesture.alive = strokeValue(cell);
    paint(gesture.cell, cell, gesture.alive);
    gesture.cell = cell;
  };

  const keyDown = event => {
    if (event.key === 'Enter') {
      event.preventDefault();
      if (!event.repeat && mode !== 'pan') { setRunning(false); paint(cursor, cursor, strokeValue(cursor)); }
      return;
    }
    const directions = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const direction = directions[event.key];
    if (!direction) return;
    event.preventDefault();
    if (mode === 'pan') {
      viewportRef.current.scrollBy(direction[1] * 40, direction[0] * 40);
      return;
    }
    const next = { row: Math.max(0, Math.min(rows - 1, cursor.row + direction[0])), column: Math.max(0, Math.min(cols - 1, cursor.column + direction[1])) };
    setCursor(next);
    const svgBox = svgRef.current.getBoundingClientRect();
    const viewBox = viewportRef.current.getBoundingClientRect();
    const left = svgBox.left + next.column * cellSize;
    const top = svgBox.top + next.row * cellSize;
    if (left < viewBox.left) viewportRef.current.scrollLeft -= viewBox.left - left;
    if (left + cellSize > viewBox.right) viewportRef.current.scrollLeft += left + cellSize - viewBox.right;
    if (top < viewBox.top) viewportRef.current.scrollTop -= viewBox.top - top;
    if (top + cellSize > viewBox.bottom) viewportRef.current.scrollTop += top + cellSize - viewBox.bottom;
  };

  const path = grid.flatMap((row, rowIndex) => row.flatMap((alive, columnIndex) => alive
    ? [`M${columnIndex * 20},${rowIndex * 20}h20v20h-20Z`] : [])).join('');

  return (
    <section className="conway-container" ref={pageRef} aria-label="Conway's Game of Life">
      <div className="conway-status">
        <h1>Conway</h1>
        <div className="conway-metrics">
          <span>Generation <strong data-testid="conway-generation">{simulation.generation}</strong></span>
          <span>Living <strong data-testid="conway-living">{living}</strong></span>
          <span className="conway-run-state">{running ? 'Running' : 'Paused'}</span>
        </div>
      </div>

      <div className={`conway-viewport conway-mode-${mode}`} ref={viewportRef} tabIndex={0} role="grid" aria-label="Life grid" aria-rowcount={rows} aria-colcount={cols} aria-activedescendant="conway-active-cell"
        onKeyDown={keyDown} onPointerDown={pointerDown} onPointerMove={pointerMove}
        onPointerUp={() => { gestureRef.current = null; }} onPointerCancel={() => { gestureRef.current = null; }} onLostPointerCapture={() => { gestureRef.current = null; }}>
        <div className="conway-scroll-space" style={{ width: zoom === 1 ? '100%' : Math.max(viewport.width, boardWidth + 16), height: zoom === 1 ? '100%' : Math.max(viewport.height, boardHeight + 16) }}>
          <svg ref={svgRef} className="conway-scene" width={boardWidth} height={boardHeight} viewBox={`0 0 ${cols * 20} ${rows * 20}`} aria-hidden="true">
            <path className="conway-living-cells" d={path} strokeWidth={borderSize} vectorEffect="non-scaling-stroke" />
            <rect className="conway-cell-cursor" x={cursor.column * 20 + 1} y={cursor.row * 20 + 1} width="18" height="18" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <div className="sr-only" role="row" aria-rowindex={cursor.row + 1}><span id="conway-active-cell" role="gridcell" aria-colindex={cursor.column + 1} aria-selected="true">Row {cursor.row + 1}, column {cursor.column + 1}: {grid[cursor.row]?.[cursor.column] ? 'alive' : 'dead'}</span></div>
      </div>

      <div className="conway-bottom-bar">
        {error && <div className="conway-errorMessage" id="conway-size-error" role="alert">{error}</div>}
        <div className="conway-toolbar">
          <div className="conway-controls" role="group" aria-label="Simulation controls">
            <button type="button" title={running ? 'Pause (Space)' : 'Run (Space)'} aria-label={running ? 'Pause simulation' : 'Run simulation'} aria-pressed={running} onClick={() => { setRunning(current => !current); viewportRef.current.focus({ preventScroll: true }); }}>{running ? <Pause /> : <Play />}</button>
            <button type="button" title="Advance one generation" aria-label="Step one generation" onClick={step}><StepForward /></button>
            <button type="button" title="Reset to loaded initial pattern" aria-label="Reset pattern" onClick={reset}><RotateCcw /></button>
            <button type="button" title="Clear grid" aria-label="Clear grid" onClick={clear}><Trash2 /></button>
          </div>
          <div className="conway-modes" role="group" aria-label="Editing mode">
            <button type="button" title="Toggle cells (click or Enter); drag to draw or erase" aria-label="Toggle cells" aria-pressed={mode === 'draw'} onClick={() => { gestureRef.current = null; setMode('draw'); }}><Pencil /></button>
            <button type="button" title="Erase cells (Enter at selected cell)" aria-label="Erase cells" aria-pressed={mode === 'erase'} onClick={() => { gestureRef.current = null; setMode('erase'); }}><Eraser /></button>
            <button type="button" title="Pan grid (drag or arrow keys)" aria-label="Pan grid" aria-pressed={mode === 'pan'} onClick={() => { gestureRef.current = null; setMode('pan'); }}><Hand /></button>
          </div>
          <div className="conway-controls conway-zoom" role="group" aria-label="View controls">
            <button type="button" title="Zoom out" aria-label="Zoom out" disabled={zoom <= 1} onClick={() => changeZoom(1 / 1.5)}><ZoomOut /></button>
            <output aria-label="Zoom">{Math.round(zoom * 100)}%</output>
            <button type="button" title="Zoom in" aria-label="Zoom in" disabled={zoom >= 32} onClick={() => changeZoom(1.5)}><ZoomIn /></button>
            <button type="button" title="Fit entire grid" aria-label="Fit grid" onClick={fitView}><Maximize /></button>
          </div>
        </div>
        <div className="conway-settings">
          <label htmlFor="conway-pattern">Pattern<select id="conway-pattern" value={pattern} onChange={event => { loadGrid(PATTERNS[event.target.value].create(), event.target.value); viewportRef.current.focus({ preventScroll: true }); }}>
            {pattern === 'custom' && <option value="custom" disabled>Custom</option>}
            {Object.entries(PATTERNS).map(([name, preset]) => <option value={name} key={name}>{preset.label}</option>)}
          </select></label>
          <label htmlFor="conway-size">Grid size<input id="conway-size" type="number" min="1" max="199" step="1" value={sizeInput} aria-invalid={Boolean(error)} aria-describedby={error ? 'conway-size-error' : undefined} onChange={event => setSizeInput(event.target.value)} onBlur={commitSize} onKeyDown={event => { if (event.key === 'Enter') event.currentTarget.blur(); }} /></label>
          <label htmlFor="conway-speed">Speed<input id="conway-speed" type="range" min="50" max="500" value={speed} onChange={event => setSpeed(Number(event.target.value))} /></label>
        </div>
      </div>
    </section>
  );
};

export default ConwaysGameLife;
