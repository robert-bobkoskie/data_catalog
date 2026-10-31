import { SHAPES } from '../assets/types';

function trimShape(shape) {
  const rows = shape.filter(row => row.some(cell => cell));
  if (rows.length === 0) return [[]];
  const minCol = Math.min(...rows.map(row => row.indexOf(true)));
  const maxCol = Math.max(...rows.map(row => row.lastIndexOf(true)));
  return rows.map(row => row.slice(minCol, maxCol + 1));
}

function UpcomingBlocks({ upcomingBlocks }) {
  return (
    <div className="upcoming">
      {upcomingBlocks.map((block, blockIndex) => {
        const shape = trimShape(SHAPES[block].shape);
        return (
          <div key={blockIndex} className="upcoming-block" role="img" aria-label={`${block} piece`}>
            {shape.map((row, rowIndex) => (
              <div key={rowIndex} className="upcoming-row">
                {row.map((isSet, cellIndex) => {
                  const cellClass = isSet ? `cell ${block}` : 'cell hidden';
                  return (
                    <div
                      key={`${blockIndex}-${rowIndex}-${cellIndex}`}
                      className={cellClass}
                    ></div>
                  );
                })}
              </div>
            ))}
          </div>
        );
      })}
    </div>
  );
}

export default UpcomingBlocks;
