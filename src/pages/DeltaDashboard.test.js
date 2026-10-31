import DeltaDashboard, { DataTable } from './DeltaDashboard';

const records = [
  { TIMESTAMP: '2024-11-18T12:00:00Z', DELTA_ACTION: 'modified', ACCOUNT_ID: '10', CUST_NAME: 'Beta', DIFFERENCES: 'CITY changed', CITY: 'Austin' },
  { TIMESTAMP: '2024-11-17T12:00:00Z', DELTA_ACTION: 'added', ACCOUNT_ID: '2', CUST_NAME: 'Alpha', DIFFERENCES: '', CITY: 'Dallas' },
  { TIMESTAMP: '2024-11-18T12:00:00Z', DELTA_ACTION: 'deleted', ACCOUNT_ID: '3', CUST_NAME: 'Gamma', DIFFERENCES: '', CITY: 'Houston' }
];

const dashboard = () => {
  const instance = new DeltaDashboard({});
  instance.state.data = records;
  instance.setState = update => { instance.state = { ...instance.state, ...update }; };
  return instance;
};

test('a point selection filters records and calculates all three totals', () => {
  const instance = dashboard();
  instance.state.selectedDate = new Date('2024-11-18T12:00:00Z');
  expect(instance.getFilteredData()).toEqual([records[0], records[2]]);
  expect(instance.getAggregatedCounts(instance.getFilteredData())).toEqual({ added: 0, deleted: 1, modified: 1 });
});

test('ranges include their endpoints and clear selection restores all records', () => {
  const instance = dashboard();
  instance.state.selectedRange = { start: new Date('2024-11-17T12:00:00Z'), end: new Date('2024-11-18T12:00:00Z') };
  expect(instance.getFilteredData()).toEqual(records);
  instance.state.selectedRange.start = new Date('2024-11-18T00:00:00Z');
  expect(instance.getFilteredData()).toHaveLength(2);
  instance._justBrushed = true;
  instance.clearSelection();
  expect(instance.getFilteredData()).toEqual(records);
  expect(instance.state.selectedDate).toBeNull();
  expect(instance.state.selectedRange).toBeNull();
  expect(instance._justBrushed).toBe(false);
});

test('an empty time range has zero records and zero totals', () => {
  const instance = dashboard();
  instance.state.selectedRange = { start: new Date('2025-01-01'), end: new Date('2025-01-02') };
  expect(instance.getFilteredData()).toEqual([]);
  expect(instance.getAggregatedCounts(instance.getFilteredData())).toEqual({ added: 0, deleted: 0, modified: 0 });
});

const table = () => new DataTable({ columns: Object.keys(records[0]).map(accessor => ({ Header: accessor, accessor })), data: records, label: 'Records' });

test('search includes hidden columns and is case-insensitive', () => {
  const instance = table();
  expect(instance.state.hiddenColumns).toContain('CITY');
  instance.state.query = '  AUSTIN ';
  expect(instance.getRows()).toEqual([records[0]]);
  instance.state.query = 'not present';
  expect(instance.getRows()).toEqual([]);
});

test('sorting handles timestamps and numeric identifiers without mutating source rows', () => {
  const instance = table();
  expect(instance.getRows()[0]).toBe(records[1]);
  instance.state.sortKey = 'ACCOUNT_ID';
  expect(instance.getRows().map(row => row.ACCOUNT_ID)).toEqual(['2', '3', '10']);
  instance.state.descending = true;
  expect(instance.getRows().map(row => row.ACCOUNT_ID)).toEqual(['10', '3', '2']);
  expect(records.map(row => row.ACCOUNT_ID)).toEqual(['10', '2', '3']);
});

test('switching to a view without the sorted column falls back to timestamp', () => {
  const instance = table();
  instance.state.sortKey = 'CITY';
  instance.props = { ...instance.props, columns: instance.props.columns.filter(column => column.accessor !== 'CITY') };
  expect(instance.getRows()[0]).toBe(records[1]);
});

test('brush selection normalizes reversed endpoints and clears point selection', () => {
  const instance = dashboard();
  instance.state.selectedDate = new Date(records[0].TIMESTAMP);
  instance.handleBrushEnd({ left: new Date(records[0].TIMESTAMP), right: new Date(records[1].TIMESTAMP) });
  expect(instance.state.selectedDate).toBeNull();
  expect(instance.state.selectedRange.start.toISOString()).toBe('2024-11-17T12:00:00.000Z');
  expect(instance.getFilteredData()).toEqual(records);
});

test('chart points are chronological and preview does not change the filter', () => {
  const instance = dashboard();
  instance.processChartData(records);
  expect(instance.state.chartData.map(point => point.x.toISOString())).toEqual(['2024-11-17T12:00:00.000Z', '2024-11-18T12:00:00.000Z']);
  instance.previewPoint(instance.state.chartData[1]);
  expect(instance.getFilteredData()).toEqual(records);
  expect(instance.state.crosshairValues.map(point => point.y)).toEqual([0, 1, 1]);
  instance.selectPoint();
  expect(instance.getFilteredData()).toEqual([records[0], records[2]]);
});

test('formatted timestamps retain fractional seconds without a duplicate timezone suffix', () => {
  expect(dashboard().formatDateTime(new Date('2024-11-17T12:00:00.123Z'))).toBe('2024-11-17 12:00:00.123');
});