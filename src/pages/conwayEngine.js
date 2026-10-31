export const advanceGrid = grid => grid.map((row, rowIndex) => row.map((cell, columnIndex) => {
  let liveNeighbors = 0;
  for (let rowOffset = -1; rowOffset <= 1; rowOffset += 1) {
    for (let columnOffset = -1; columnOffset <= 1; columnOffset += 1) {
      if (rowOffset === 0 && columnOffset === 0) continue;
      const neighborRow = rowIndex + rowOffset;
      const neighborColumn = columnIndex + columnOffset;
      if (neighborRow >= 0 && neighborRow < grid.length && neighborColumn >= 0 && neighborColumn < row.length) {
        liveNeighbors += grid[neighborRow][neighborColumn] ? 1 : 0;
      }
    }
  }
  return liveNeighbors === 3 || (cell && liveNeighbors === 2);
}));

export const countLiving = grid => grid.reduce((total, row) => total + row.filter(Boolean).length, 0);

export const paintStroke = (grid, start, end, alive) => {
  if (!end) return grid;
  const first = start || end;
  const steps = Math.max(Math.abs(end.row - first.row), Math.abs(end.column - first.column));
  const next = [...grid];
  const copiedRows = new Set();
  for (let step = 0; step <= steps; step += 1) {
    const fraction = steps === 0 ? 0 : step / steps;
    const row = Math.round(first.row + (end.row - first.row) * fraction);
    const column = Math.round(first.column + (end.column - first.column) * fraction);
    if (row < 0 || column < 0 || row >= grid.length || column >= grid[0].length || next[row][column] === alive) continue;
    if (!copiedRows.has(row)) {
      next[row] = [...next[row]];
      copiedRows.add(row);
    }
    next[row][column] = alive;
  }
  return copiedRows.size > 0 ? next : grid;
};