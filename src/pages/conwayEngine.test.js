import { createHash } from 'crypto';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import ConwaysGameLife, { PATTERNS, createEmptyGrid } from './ConwaysGameLife';
import { advanceGrid, countLiving, paintStroke } from './conwayEngine';

const originalStep = grid => grid.map((row, rowIndex) => row.map((alive, columnIndex) => {
  const neighbors = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  const count = neighbors.reduce((total, [rowOffset, columnOffset]) => {
    const neighborRow = rowIndex + rowOffset;
    const neighborColumn = columnIndex + columnOffset;
    return total + (neighborRow >= 0 && neighborRow < grid.length && neighborColumn >= 0 && neighborColumn < row.length && grid[neighborRow][neighborColumn] ? 1 : 0);
  }, 0);
  if (alive && (count < 2 || count > 3)) return false;
  if (!alive && count === 3) return true;
  return alive;
}));

test.each(Object.keys(PATTERNS))('%s preserves the original seed and its first 20 generations', name => {
  let expected = PATTERNS[name].create();
  let actual = PATTERNS[name].create();
  const digest = grid => createHash('sha256').update(JSON.stringify(grid)).digest('hex');
  const initial = { rows: actual.length, columns: actual[0].length, living: countLiving(actual), digest: digest(actual) };
  for (let generation = 0; generation < 20; generation += 1) {
    expected = originalStep(expected);
    actual = advanceGrid(actual);
    expect(actual).toEqual(expected);
  }
  expect({ initial, generation20: digest(actual) }).toMatchSnapshot();
});

test('a blinker repeats after two generations without mutating its initial grid', () => {
  const grid = createEmptyGrid(5, 5);
  grid[2][1] = grid[2][2] = grid[2][3] = true;
  const next = advanceGrid(grid);
  expect(next[1][2] && next[2][2] && next[3][2]).toBe(true);
  expect(advanceGrid(next)).toEqual(grid);
  expect(grid[1][2]).toBe(false);
});

test('a block remains stable and isolated cells die', () => {
  const grid = [[true, true, false], [true, true, false], [false, false, false]];
  expect(advanceGrid(grid)).toEqual(grid);
  expect(advanceGrid([[true]])).toEqual([[false]]);
});

test('opposite edges do not wrap', () => {
  const grid = createEmptyGrid(5, 5);
  grid[0][0] = grid[0][4] = grid[4][0] = true;
  expect(countLiving(advanceGrid(grid))).toBe(0);
});

test('drag painting fills skipped cells and is idempotent on revisits', () => {
  const grid = createEmptyGrid(8, 8);
  const start = { row: 1, column: 1 };
  const end = { row: 6, column: 6 };
  const painted = paintStroke(grid, start, end, true);
  expect(countLiving(painted)).toBe(6);
  expect(countLiving(grid)).toBe(0);
  expect(paintStroke(painted, end, start, true)).toBe(painted);
  expect(countLiving(paintStroke(painted, start, end, false))).toBe(0);
});

test('maximum-size grids advance without changing dimensions', () => {
  const grid = createEmptyGrid(199, 199);
  grid[99][98] = grid[99][99] = grid[99][100] = true;
  const next = advanceGrid(grid);
  expect(next).toHaveLength(199);
  expect(next[0]).toHaveLength(199);
  expect(countLiving(next)).toBe(3);
});

describe('Conway input controls', () => {
  let container;
  let root;
  let viewport;
  let originalObserver;
  let originalActEnvironment;

  beforeEach(() => {
    originalObserver = global.ResizeObserver;
    originalActEnvironment = global.IS_REACT_ACT_ENVIRONMENT;
    global.ResizeObserver = class { observe() {} disconnect() {} };
    global.IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    const mountGame = root.render.bind(root);
    act(() => mountGame(<ConwaysGameLife />));
    viewport = container.querySelector('[role="grid"]');
    viewport.scrollTo = jest.fn();
    viewport.setPointerCapture = jest.fn();
    jest.spyOn(container.querySelector('.conway-scene'), 'getBoundingClientRect').mockReturnValue({ left: 0, top: 0, width: 150, height: 150 });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.restoreAllMocks();
    global.ResizeObserver = originalObserver;
    global.IS_REACT_ACT_ENVIRONMENT = originalActEnvironment;
  });

  const press = (target, key, repeat = false) => act(() => {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, repeat, bubbles: true, cancelable: true }));
  });

  const pointer = (type, column, row) => act(() => {
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.assign(event, { isPrimary: true, button: 0, pointerId: 1, clientX: column * 10 + 5, clientY: row * 10 + 5 });
    viewport.dispatchEvent(event);
  });

  test('Space starts on entry and after choosing a pattern, ignoring key repeats', () => {
    expect(document.activeElement).toBe(viewport);
    press(viewport, ' ');
    expect(container.querySelector('[aria-label="Pause simulation"]')).not.toBeNull();
    press(viewport, ' ', true);
    expect(container.querySelector('[aria-label="Pause simulation"]')).not.toBeNull();
    const select = container.querySelector('#conway-pattern');
    select.focus();
    act(() => {
      select.value = 'beacon';
      select.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(document.activeElement).toBe(viewport);
    expect(container.querySelector('[aria-label="Run simulation"]')).not.toBeNull();
    press(document.activeElement, ' ');
    expect(container.querySelector('[aria-label="Pause simulation"]')).not.toBeNull();
    press(viewport, ' ');
    expect(container.querySelector('[aria-label="Run simulation"]')).not.toBeNull();
  });

  test('Space outside the board works without hijacking native controls', () => {
    for (const control of container.querySelectorAll('input, select, button')) {
      press(control, ' ');
      expect(container.querySelector('[aria-label="Run simulation"]')).not.toBeNull();
    }
    press(document.body, ' ');
    expect(container.querySelector('[aria-label="Pause simulation"]')).not.toBeNull();
  });

  test('clicks and Enter toggle cells while drag revisits preserve the stroke action', () => {
    act(() => container.querySelector('[aria-label="Clear grid"]').click());
    const living = () => container.querySelector('[data-testid="conway-living"]').textContent;
    pointer('pointerdown', 2, 2);
    pointer('pointerup', 2, 2);
    expect(living()).toBe('1');
    pointer('pointerdown', 2, 2);
    pointer('pointerup', 2, 2);
    expect(living()).toBe('0');
    for (const expected of ['6', '0']) {
      pointer('pointerdown', 2, 2);
      pointer('pointermove', 7, 2);
      pointer('pointermove', 2, 2);
      pointer('pointerup', 2, 2);
      expect(living()).toBe(expected);
    }
    press(viewport, 'Enter');
    expect(living()).toBe('1');
    press(viewport, 'Enter', true);
    expect(living()).toBe('1');
    press(viewport, 'Enter');
    expect(living()).toBe('0');
    act(() => container.querySelector('[aria-label="Erase cells"]').click());
    pointer('pointerdown', 2, 2);
    pointer('pointerup', 2, 2);
    expect(living()).toBe('0');
  });
});