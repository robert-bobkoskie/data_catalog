/* DeltaDashboard.js */

import React, { Component } from 'react';
import { ArrowDown, ArrowUp, ChevronsUpDown, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Columns3, RotateCcw, Search } from 'lucide-react';
import Papa from 'papaparse';
import { XYPlot, XAxis, YAxis, VerticalGridLines, HorizontalGridLines, LineSeries, Highlight, Crosshair, AreaSeries } from 'react-vis';
import 'react-vis/dist/style.css';
import './DeltaDashboard.css';

export class DataTable extends Component {
  constructor(props) {
    super(props);
    this.state = { query: '', sortKey: 'TIMESTAMP', descending: false, hiddenColumns: this.defaultHiddenColumns(), page: 0, pageSize: 50 };
    this.scrollRef = React.createRef();
  }

  defaultHiddenColumns = () => this.props.columns.filter(column => !['TIMESTAMP', 'ACCOUNT_ID', 'DELTA_ACTION', 'DIFFERENCES', 'SERVICE_ACCOUNT_ID', 'CUST_ID', 'CUST_NAME'].includes(column.accessor)).map(column => column.accessor);

  componentDidUpdate(previousProps, previousState) {
    if (previousProps.scope !== this.props.scope) this.setState({ page: 0 });
    if (previousProps.scope !== this.props.scope || previousState.page !== this.state.page || previousState.query !== this.state.query || previousState.sortKey !== this.state.sortKey || previousState.descending !== this.state.descending || previousState.pageSize !== this.state.pageSize) {
      this.scrollRef.current.scrollTop = 0;
    }
  }

  getRows = () => {
    const { columns, data } = this.props;
    const { query, sortKey, descending } = this.state;
    const search = query.trim().toLowerCase();
    const rows = data.filter(row => !search || columns.some(column => String(row[column.accessor] ?? '').toLowerCase().includes(search)));
    const key = columns.some(column => column.accessor === sortKey) ? sortKey : 'TIMESTAMP';
    return rows.sort((left, right) => {
      const difference = key === 'TIMESTAMP'
        ? new Date(left[key]).getTime() - new Date(right[key]).getTime()
        : String(left[key] ?? '').localeCompare(String(right[key] ?? ''), undefined, { numeric: true, sensitivity: 'base' });
      return descending ? -difference : difference;
    });
  }

  render() {
    const { columns, data, label } = this.props;
    const { query, sortKey, descending, hiddenColumns, pageSize } = this.state;
    const visibleColumns = columns.filter(column => !hiddenColumns.includes(column.accessor));
    const rows = this.getRows();
    const lastPage = Math.max(0, Math.ceil(rows.length / pageSize) - 1);
    const page = Math.min(this.state.page, lastPage);
    const effectiveSort = columns.some(column => column.accessor === sortKey) ? sortKey : 'TIMESTAMP';
    const widthFor = column => column.accessor === 'TIMESTAMP' ? 228 : column.accessor === 'ACCOUNT_ID' ? 152 : column.accessor === 'DIFFERENCES' ? 360 : 180;
    const pinClass = column => column.accessor === 'TIMESTAMP' ? 'delta-pin-time' : column.accessor === 'ACCOUNT_ID' ? 'delta-pin-account' : '';
    return (
      <>
        <div className="delta-table-toolbar">
          <label className="delta-table-search"><Search size={16} aria-hidden="true" /><input type="search" value={query} aria-label={`Search ${label.toLowerCase()}`} placeholder={`Search ${label.toLowerCase()}`} onChange={event => this.setState({ query: event.target.value, page: 0 })} /></label>
          <span className="delta-table-result-count" role="status">{rows.length.toLocaleString()} of {data.length.toLocaleString()} {label.toLowerCase()}</span>
          <details className="delta-column-menu" onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false; }} onKeyDown={event => { if (event.key === 'Escape') { event.currentTarget.open = false; event.currentTarget.querySelector('summary').focus(); } }}>
            <summary><Columns3 size={16} /> Columns</summary>
            <div className="delta-column-options">
              <div className="delta-column-actions"><button type="button" onClick={() => this.setState({ hiddenColumns: [] })}>Show all</button><button type="button" onClick={() => this.setState({ hiddenColumns: this.defaultHiddenColumns() })}>Reset</button></div>
              {columns.map(column => <label key={column.accessor}><input type="checkbox" checked={!hiddenColumns.includes(column.accessor)} disabled={['TIMESTAMP', 'ACCOUNT_ID'].includes(column.accessor)} onChange={event => this.setState({ hiddenColumns: event.target.checked ? hiddenColumns.filter(name => name !== column.accessor) : [...hiddenColumns, column.accessor] })} />{column.Header}</label>)}
            </div>
          </details>
        </div>
        <div className="delta-dashboard-table-container" ref={this.scrollRef} tabIndex={0} role="region" aria-label={`${label} table`}>
          <table className="delta-dashboard-data-table" aria-label={label} style={{ width: visibleColumns.reduce((total, column) => total + widthFor(column), 0) }}>
            <colgroup>{visibleColumns.map(column => <col key={column.accessor} style={{ width: widthFor(column) }} />)}</colgroup>
            <thead><tr>{visibleColumns.map(column => (
              <th scope="col" key={column.accessor} className={pinClass(column)} aria-sort={effectiveSort === column.accessor ? descending ? 'descending' : 'ascending' : 'none'}>
                <button type="button" title={`Sort by ${column.Header}`} onClick={() => this.setState({ sortKey: column.accessor, descending: effectiveSort === column.accessor ? !descending : false, page: 0 })}>
                  {column.Header}{effectiveSort === column.accessor ? descending ? <ArrowDown size={14} /> : <ArrowUp size={14} /> : <ChevronsUpDown size={14} />}
                </button>
              </th>
            ))}</tr></thead>
            <tbody>{rows.slice(page * pageSize, (page + 1) * pageSize).map((row, rowIndex) => (
              <tr key={rowIndex}>{visibleColumns.map(column => (
                <td key={column.accessor} className={`${pinClass(column)} ${column.accessor === 'DIFFERENCES' ? 'delta-difference-cell' : ''}`} title={String(row[column.accessor] ?? '')}>{row[column.accessor]}</td>
              ))}</tr>
            ))}</tbody>
          </table>
          {rows.length === 0 && <p className="delta-empty" role="status">No matching {label.toLowerCase()}.</p>}
        </div>
        <div className="delta-table-pagination">
          <label>Rows per page <select value={pageSize} onChange={event => this.setState({ pageSize: Number(event.target.value), page: 0 })}>{[25, 50, 100].map(size => <option key={size} value={size}>{size}</option>)}</select></label>
          <span>{rows.length ? page * pageSize + 1 : 0} to {Math.min((page + 1) * pageSize, rows.length)} of {rows.length}</span>
          <div className="delta-page-buttons">
            {[
              { name: 'First page', Icon: ChevronsLeft, target: 0, disabled: page === 0 },
              { name: 'Previous page', Icon: ChevronLeft, target: page - 1, disabled: page === 0 },
              { name: 'Next page', Icon: ChevronRight, target: page + 1, disabled: page === lastPage },
              { name: 'Last page', Icon: ChevronsRight, target: lastPage, disabled: page === lastPage }
            ].map(({ name, Icon, target, disabled }) => <button type="button" key={name} title={name} aria-label={name} disabled={disabled} onClick={() => this.setState({ page: target })}><Icon size={16} /></button>)}
          </div>
        </div>
      </>
    );
  }
}

class DeltaDashboard extends Component {
  constructor(props) {
    super(props);
    this.state = {
      data: [],
      loading: true,
      error: '',
      activeTab: 'records',
      chartWidth: 600,
      chartHeight: 300,
      chartData: [],
      crosshairValues: [],
      selectedDate: null,
      selectedRange: null,
    };
    this.pageRef = React.createRef();
    this.plotRef = React.createRef();
    this._justBrushed = false;
  }

  componentDidMount() {
    this.resizeObserver = new ResizeObserver(this.measureChart);
    this.resizeObserver.observe(this.pageRef.current);
    window.addEventListener('resize', this.measureChart);
    this.measureChart();
    this.abortController = new AbortController();
    fetch(`${process.env.PUBLIC_URL}/mock_adi_delta_table_data.csv`, { signal: this.abortController.signal })
      .then(response => {
        if (!response.ok) {
          throw new Error('Network response was not ok ' + response.statusText);
        }
        return response.text();
      })
      .then(csvText => {
        Papa.parse(csvText, {
          header: true,
          complete: (results) => {
            const validData = results.data.filter(row => !isNaN(new Date(row.TIMESTAMP).getTime()));
            this.setState({ data: validData, loading: false }, () => this.processChartData(validData));
          }
        });
      })
      .catch(error => {
        if (error.name !== 'AbortError') this.setState({ loading: false, error: 'Unable to load dashboard data. Reload the page to try again.' });
      });
  }

  componentWillUnmount() {
    this.resizeObserver.disconnect();
    window.removeEventListener('resize', this.measureChart);
    this.abortController.abort();
  }

  measureChart = () => {
    const page = this.pageRef.current;
    const style = getComputedStyle(page);
    const chartWidth = Math.max(1, Math.floor(this.plotRef.current?.getBoundingClientRect().width || page.getBoundingClientRect().width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight)));
    const chartHeight = Math.max(210, Math.min(320, Math.round(window.innerHeight * 0.36)));
    if (chartWidth !== this.state.chartWidth || chartHeight !== this.state.chartHeight) this.setState({ chartWidth, chartHeight });
  }

  processChartData = (data) => {
    const groupedData = data.reduce((acc, row) => {
      const dateTime = new Date(row.TIMESTAMP).toISOString();
      if (!acc[dateTime]) acc[dateTime] = { added: 0, deleted: 0, modified: 0 };
      if (Object.prototype.hasOwnProperty.call(acc[dateTime], row.DELTA_ACTION)) acc[dateTime][row.DELTA_ACTION] += 1;
      return acc;
    }, {});

    const chartData = Object.keys(groupedData).sort().map(dateTime => ({
      x: new Date(dateTime),
      y: groupedData[dateTime]
    }));

    this.setState({ chartData });
  }

  getFilteredData = () => {
    const { data, selectedRange, selectedDate } = this.state;

    if (selectedRange) {
      const { start, end } = selectedRange;
      return data.filter(row => {
        const date = new Date(row.TIMESTAMP);
        return date >= start && date <= end;
      });
    }

    if (selectedDate) {
      const dateStr = selectedDate.toISOString();
      return data.filter(row => new Date(row.TIMESTAMP).toISOString() === dateStr);
    }

    return data;
  }

  clearSelection = () => {
    this._justBrushed = false;
    this.setState({ selectedDate: null, selectedRange: null, crosshairValues: [] });
  }

  formatDateTime = (date) => {
    return new Date(date).toISOString().replace('T', ' ').replace(/\.000Z$|Z$/, '');
  }

  getAggregatedCounts = (data) => {
    const aggregatedCounts = data.reduce((acc, row) => {
      if (row.DELTA_ACTION === 'added') acc.added += 1;
      if (row.DELTA_ACTION === 'deleted') acc.deleted += 1;
      if (row.DELTA_ACTION === 'modified') acc.modified += 1;
      return acc;
    }, { added: 0, deleted: 0, modified: 0 });
    return aggregatedCounts;
  }

  handleBrushEnd = (area) => {
    if (!area) return;
    this._justBrushed = true;
    this.setState({ selectedRange: { start: new Date(Math.min(+area.left, +area.right)), end: new Date(Math.max(+area.left, +area.right)) }, selectedDate: null, crosshairValues: [] });
  }

  previewPoint = point => {
    if (point) this.setState({ crosshairValues: ['added', 'deleted', 'modified'].map(action => ({ x: point.x, y: point.y[action] })) });
  }

  selectPoint = () => {
    if (this.state.crosshairValues.length) this.setState({ selectedDate: this.state.crosshairValues[0].x, selectedRange: null });
  }

  handleChartKeyDown = event => {
    const { chartData, crosshairValues } = this.state;
    if (event.key === 'Escape') { this.clearSelection(); return; }
    if (event.key === 'Enter') { event.preventDefault(); this.selectPoint(); return; }
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key) || !chartData.length) return;
    event.preventDefault();
    const current = chartData.findIndex(point => +point.x === +crosshairValues[0]?.x);
    const index = event.key === 'Home' ? 0 : event.key === 'End' ? chartData.length - 1 : Math.max(0, Math.min(chartData.length - 1, current + (event.key === 'ArrowLeft' ? -1 : 1)));
    this.previewPoint(chartData[index]);
  }

  render() {
    const { chartData, chartWidth, chartHeight, crosshairValues, selectedDate, selectedRange, activeTab, loading, error } = this.state;
    const filteredData = this.getFilteredData();
    const aggregatedCounts = this.getAggregatedCounts(filteredData);

    const columns = [
      { Header: 'TIMESTAMP', accessor: 'TIMESTAMP' },
      { Header: 'ACCOUNT_ID', accessor: 'ACCOUNT_ID' },
      { Header: 'DELTA_ACTION', accessor: 'DELTA_ACTION' },
      { Header: 'DIFFERENCES', accessor: 'DIFFERENCES' },
      { Header: 'SERV_ACC_PT_ID', accessor: 'SERV_ACC_PT_ID' },
      { Header: 'SERVICE_ACCOUNT_ID', accessor: 'SERVICE_ACCOUNT_ID' },
      { Header: 'CUST_ID', accessor: 'CUST_ID' },
      { Header: 'CUST_NAME', accessor: 'CUST_NAME' },
      { Header: 'SITE_ID', accessor: 'SITE_ID' },
      { Header: 'LOC_ID', accessor: 'LOC_ID' },
      { Header: 'ADDRESS', accessor: 'ADDRESS' },
      { Header: 'CITY', accessor: 'CITY' },
      { Header: 'STATE_ABBR', accessor: 'STATE_ABBR' },
      { Header: 'ZIP', accessor: 'ZIP' },
      { Header: 'COUNTRY_NAME', accessor: 'COUNTRY_NAME' },
      { Header: 'BUILDING', accessor: 'BUILDING' },
      { Header: 'ROOM', accessor: 'ROOM' },
      { Header: 'FLOOR', accessor: 'FLOOR' },
      { Header: 'SERV_ID', accessor: 'SERV_ID' },
      { Header: 'PORT_STATE', accessor: 'PORT_STATE' },
      { Header: 'SERV_NAME', accessor: 'SERV_NAME' },
      { Header: 'CKT_ID', accessor: 'CKT_ID' },
      { Header: 'ACC_CKT', accessor: 'ACC_CKT' },
      { Header: 'IOC1', accessor: 'IOC1' },
      { Header: 'MCN', accessor: 'MCN' }
    ];

    const differenceColumns = [
      { Header: 'TIMESTAMP', accessor: 'TIMESTAMP' },
      { Header: 'ACCOUNT_ID', accessor: 'ACCOUNT_ID' },
      { Header: 'DIFFERENCES', accessor: 'DIFFERENCES' },
      { Header: 'SERVICE_ACCOUNT_ID', accessor: 'SERVICE_ACCOUNT_ID' },
      { Header: 'CUST_ID', accessor: 'CUST_ID' },
    ];

    // Compute Y domain from data for vertical line rendering
    const allY = chartData.flatMap(d => [d.y.added, d.y.deleted, d.y.modified]);
    const yMin = Math.min(...allY, 0);
    const yMax = Math.max(...allY, 1);

    // Filtered data for the differences table
    const filteredDifferences = filteredData.filter(row => row.DIFFERENCES);

    return (
      <div className="delta-dashboard-page-container" ref={this.pageRef}>
		<div className="delta-dashboard-header">
	      <h1 className="h1-text">Delta Dashboard</h1>
        </div>
        {loading ? (
          <p role="status">Loading data...</p>
        ) : error ? (
          <p role="alert">{error}</p>
        ) : this.state.data.length === 0 ? (
          <p role="status">No records available.</p>
        ) : (
          <div className="delta-dashboard-content-wrapper">
            <div className="delta-chart-heading">
              <h2>Change history</h2>
              <div className="delta-chart-legend" aria-label="Chart legend">
                <span><i className="delta-line-key delta-added" aria-hidden="true" />Added</span>
                <span><i className="delta-line-key delta-deleted" aria-hidden="true" />Deleted</span>
                <span><i className="delta-line-key delta-modified" aria-hidden="true" />Modified</span>
              </div>
            </div>
            <div className="delta-dashboard-plot-container" ref={this.plotRef} tabIndex={0} role="group" aria-label="Change history chart. Arrow keys preview timestamps, Enter selects, Escape clears selection."
              style={{ '--delta-tooltip-width': `${Math.max(100, Math.min(260, Math.floor((chartWidth - 60) / 2)))}px` }}
              onFocus={() => { if (!this.state.crosshairValues.length) this.previewPoint(chartData[0]); }}
              onBlur={() => this.setState({ crosshairValues: [] })}
              onKeyDown={this.handleChartKeyDown}
              onMouseDownCapture={() => { this._justBrushed = false; }}>
              <XYPlot
                xType="time"
                width={chartWidth}
                height={chartHeight}
                margin={{ left: 44, right: 16, top: 16, bottom: 46 }}
                yDomain={[yMin, yMax]}
                style={{ backgroundColor: 'var(--delta-plot-bg)' }}
                onMouseLeave={() => this.setState({ crosshairValues: [] })}
                onClick={() => {
                  if (this._justBrushed) {
                    this._justBrushed = false;
                    return;
                  }
                  this.selectPoint();
                }}
              >
                <VerticalGridLines />
                <HorizontalGridLines />
                <XAxis title="Date (UTC)" tickTotal={Math.max(2, Math.floor(chartWidth / 110))} tickFormat={value => new Date(value).toLocaleDateString('en-US', { timeZone: 'UTC', month: 'short', day: 'numeric' })} />
                <YAxis title="Changes" tickTotal={5} tickFormat={value => Number.isInteger(value) ? value : ''} />
                {/* Persistent shaded region for range selection */}
                {selectedRange && chartData.length > 0 && (
                  <AreaSeries
                    className="delta-range-selection"
                    data={[
                      { x: selectedRange.start, y: yMax },
                      { x: selectedRange.end, y: yMax }
                    ]}
                    getNull={() => true}
                    color="var(--delta-selection)"
                    opacity={0.18}
                    style={{ pointerEvents: 'none' }}
                  />
                )}
                {/* Persistent vertical line at clicked date */}
                {selectedDate && (
                  <LineSeries
                    className="delta-point-selection"
                    data={[{ x: selectedDate, y: yMin }, { x: selectedDate, y: yMax }]}
                    color="var(--delta-ink)"
                    strokeWidth={2}
                    style={{ pointerEvents: 'none' }}
                  />
                )}
                <LineSeries
                  className="delta-added-series"
                  data={chartData.map(d => ({ x: d.x, y: d.y.added }))}
                  curve="curveBasis"
                  color="var(--delta-added)"
                  strokeWidth={2}
                  onNearestX={(value) => {
                    const idx = chartData.findIndex(d => d.x.getTime() === value.x.getTime());
                    if (idx >= 0) {
                      this.previewPoint(chartData[idx]);
                    }
                  }}
                />
                <LineSeries
                  className="delta-deleted-series"
                  data={chartData.map(d => ({ x: d.x, y: d.y.deleted }))}
                  curve="curveBasis"
                  color="var(--delta-deleted)"
                  strokeWidth={2}
                  strokeDasharray="7 3"
                />
                <LineSeries
                  className="delta-modified-series"
                  data={chartData.map(d => ({ x: d.x, y: d.y.modified }))}
                  curve="curveBasis"
                  color="var(--delta-modified)"
                  strokeWidth={2}
                  strokeDasharray="2 3"
                />
                <Crosshair
                  values={crosshairValues}
                  style={{ line: { background: 'var(--delta-ink)', width: '1px' } }}
                >
                  {crosshairValues.length > 0 ? (
                    <div className="delta-dashboard-crosshair-tooltip">
                      <p><strong>{this.formatDateTime(crosshairValues[0].x)} UTC</strong></p>
                      <p><span className="delta-line-key delta-added" />Added: {crosshairValues[0].y}</p>
                      <p><span className="delta-line-key delta-deleted" />Deleted: {crosshairValues[1].y}</p>
                      <p><span className="delta-line-key delta-modified" />Modified: {crosshairValues[2].y}</p>
                    </div>
                  ) : <div />}
                </Crosshair>
                <Highlight
                  enableY={false}
                  onBrushEnd={this.handleBrushEnd}
                />
              </XYPlot>
            </div>
            <section className="delta-dashboard-selection" aria-label="Chart selection">
              <div className="delta-dashboard-selection-label" role="status">
                {selectedRange ? `${this.formatDateTime(selectedRange.start)} to ${this.formatDateTime(selectedRange.end)} UTC`
                  : selectedDate ? `${this.formatDateTime(selectedDate)} UTC` : 'All dates'}
              </div>
              <div className="delta-dashboard-selection-counts">
                <span>Added <strong>{aggregatedCounts.added}</strong></span>
                <span>Deleted <strong>{aggregatedCounts.deleted}</strong></span>
                <span>Modified <strong>{aggregatedCounts.modified}</strong></span>
              </div>
              <button type="button" className="delta-dashboard-clear" onClick={this.clearSelection} disabled={!selectedDate && !selectedRange} title="Clear chart selection"><RotateCcw size={16} /> Clear selection</button>
            </section>
            <div className="delta-dashboard-tabs" role="tablist" aria-label="Data view">
              {['records', 'differences'].map(tab => (
                <button type="button" key={tab} role="tab" id={`delta-${tab}-tab`} aria-selected={activeTab === tab} aria-controls="delta-table-panel" tabIndex={activeTab === tab ? 0 : -1}
                  onKeyDown={event => {
                    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
                      event.preventDefault();
                      const next = event.key === 'Home' ? 'records' : event.key === 'End' ? 'differences' : tab === 'records' ? 'differences' : 'records';
                      this.setState({ activeTab: next }, () => document.getElementById(`delta-${next}-tab`).focus());
                    }
                  }}
                  onClick={() => this.setState({ activeTab: tab })}>
                  {tab === 'records' ? 'Records' : 'Differences'} <span>{tab === 'records' ? filteredData.length : filteredDifferences.length}</span>
                </button>
              ))}
            </div>
            <div id="delta-table-panel" role="tabpanel" aria-labelledby={`delta-${activeTab}-tab`}>
              <DataTable label={activeTab === 'records' ? 'Records' : 'Differences'} scope={`${activeTab}:${selectedDate?.getTime()}:${selectedRange?.start}:${selectedRange?.end}`} columns={activeTab === 'records' ? columns : differenceColumns} data={activeTab === 'records' ? filteredData : filteredDifferences} />
            </div>
          </div>
        )}
      </div>
    );
  }
}

export default DeltaDashboard;
