import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Activity, AlertTriangle, ArrowDownRight, ArrowUpRight, Bell, CalendarDays,
  Check, ChevronDown, CircleDollarSign, Clock3, Command, Gauge, LayoutDashboard,
  LoaderCircle, Search, Server, ShieldAlert, SlidersHorizontal, Sparkles,
  TrendingUp, X,
} from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import { getMetadata, getSummary, getUsage } from './api.js';

const numberFormat = new Intl.NumberFormat('en-US');
const moneyFormat = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const shortDate = (date) => new Date(`${date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const prettyService = (service = '') => service.split('-').map((part) => part[0]?.toUpperCase() + part.slice(1)).join(' ');

function Sidebar() {
  const [activeSection, setActiveSection] = useState(() => window.location.hash.slice(1) || 'overview');

  useEffect(() => {
    const syncActiveSection = () => setActiveSection(window.location.hash.slice(1) || 'overview');
    window.addEventListener('hashchange', syncActiveSection);
    return () => window.removeEventListener('hashchange', syncActiveSection);
  }, []);

  const navigation = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'services', label: 'Services', icon: Server, count: '8' },
    { id: 'trends', label: 'Usage trends', icon: TrendingUp },
    { id: 'quality', label: 'Data quality', icon: ShieldAlert, dot: true },
  ];

  return <aside className="sidebar">
    <a className="brand" href="#overview" aria-label="Pulse home">
      <span className="brand-mark"><Activity size={19} strokeWidth={2.5} /></span><span>pulse<span className="brand-period">.</span></span>
    </a>
    <div className="workspace-label">WORKSPACE</div>
    <div className="workspace-switch"><span className="workspace-avatar">A</span><span><b>Acme Platform</b><small>Engineering</small></span><ChevronDown size={15} /></div>
    <div className="nav-label">MONITOR</div>
    <nav className="main-nav">
      {navigation.map(({ id, label, icon: Icon, count, dot }) => <a
        key={id}
        className={`nav-item${activeSection === id ? ' active' : ''}`}
        href={`#${id}`}
        onClick={() => setActiveSection(id)}
      ><Icon size={17} />{label}{count && <span className="nav-count">{count}</span>}{dot && <span className="nav-dot" />}</a>)}
    </nav>
    <div className="sidebar-bottom">
      <div className="status-card"><span className="status-pulse" /><span><b>All systems operational</b><small>Last checked just now</small></span></div>
      <div className="profile"><div className="profile-avatar">SK</div><span><b>Suraj Kumar</b><small>Admin</small></span><ChevronDown size={15} /></div>
    </div>
  </aside>;
}

function SelectFilter({ label, value, onChange, options, allLabel }) {
  return <label className="filter-control"><span>{label}</span><span className="select-wrap"><select value={value} onChange={(event) => onChange(event.target.value)}>
    <option value="">{allLabel}</option>{options.map((option) => <option key={option} value={option}>{label === 'Service' ? prettyService(option) : option}</option>)}
  </select><ChevronDown size={14} /></span></label>;
}

function MetricCard({ title, value, subtitle, icon: Icon, tone, trend, trendLabel }) {
  return <article className="metric-card">
    <div className="metric-top"><span>{title}</span><span className={`metric-icon ${tone}`}><Icon size={18} /></span></div>
    <div className="metric-value">{value}</div>
    <div className="metric-foot"><span className={`metric-trend ${trend || ''}`}>{trend === 'down' ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}{trendLabel}</span><span>{subtitle}</span></div>
  </article>;
}

function ChartCard({ title, detail, icon: Icon, children, className = '' }) {
  return <section className={`panel chart-panel ${className}`}>
    <div className="panel-heading"><div className="panel-title-icon"><span className="chart-icon"><Icon size={17} /></span><div><h2>{title}</h2><p>{detail}</p></div></div><button className="icon-button" aria-label="Chart options"><Command size={16} /></button></div>
    {children}
  </section>;
}

function EmptyChart() {
  return <div className="chart-empty">No records match these filters.</div>;
}

function RequestsChart({ data }) {
  return <ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 14, right: 8, left: -14, bottom: 0 }}>
    <defs><linearGradient id="requestFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5b75e8" stopOpacity={0.24} /><stop offset="95%" stopColor="#5b75e8" stopOpacity={0.015} /></linearGradient></defs>
    <CartesianGrid vertical={false} stroke="#edf0f5" /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#929bad', fontSize: 11 }} dy={9} minTickGap={22} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#929bad', fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} /><Tooltip content={<MetricTooltip kind="requests" />} />
    <Area type="monotone" dataKey="requests" stroke="#6579e8" strokeWidth={2.5} fill="url(#requestFill)" activeDot={{ r: 5, strokeWidth: 0 }} />
  </AreaChart></ResponsiveContainer>;
}

function ErrorsChart({ data }) {
  return <ResponsiveContainer width="100%" height="100%"><AreaChart data={data} margin={{ top: 14, right: 8, left: -14, bottom: 0 }}>
    <defs><linearGradient id="errorFill" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#ee796c" stopOpacity={0.2} /><stop offset="95%" stopColor="#ee796c" stopOpacity={0.015} /></linearGradient></defs>
    <CartesianGrid vertical={false} stroke="#edf0f5" /><XAxis dataKey="label" axisLine={false} tickLine={false} tick={{ fill: '#929bad', fontSize: 11 }} dy={9} minTickGap={22} /><YAxis axisLine={false} tickLine={false} tick={{ fill: '#929bad', fontSize: 11 }} tickFormatter={(v) => numberFormat.format(v)} /><Tooltip content={<MetricTooltip kind="errors" />} />
    <Area type="monotone" dataKey="errors" stroke="#e97568" strokeWidth={2.5} fill="url(#errorFill)" activeDot={{ r: 5, strokeWidth: 0 }} />
  </AreaChart></ResponsiveContainer>;
}

function MetricTooltip({ active, payload, label, kind }) {
  if (!active || !payload?.length) return null;
  return <div className="chart-tooltip"><b>{label}</b><span>{kind === 'requests' ? numberFormat.format(payload[0].value) : numberFormat.format(payload[0].value)} {kind}</span></div>;
}

function ServiceChart({ data }) {
  return <ResponsiveContainer width="100%" height="100%"><BarChart data={data} layout="vertical" margin={{ top: 2, right: 18, left: 5, bottom: 2 }} barSize={13}>
    <CartesianGrid horizontal={false} stroke="#edf0f5" /><XAxis type="number" axisLine={false} tickLine={false} tick={{ fill: '#929bad', fontSize: 11 }} tickFormatter={(v) => `${(v / 1000).toFixed(0)}k`} /><YAxis type="category" dataKey="label" width={112} axisLine={false} tickLine={false} tick={{ fill: '#586174', fontSize: 11 }} /><Tooltip formatter={(v) => [numberFormat.format(v), 'Requests']} cursor={{ fill: '#f6f7fb' }} /><Bar dataKey="requests" fill="#7484e9" radius={[0, 5, 5, 0]} />
  </BarChart></ResponsiveContainer>;
}

function QualityPanel({ issues }) {
  const descriptions = {
    exact_duplicates_removed: ['Duplicate removed', 'An identical record was removed before aggregation.', 'muted'],
    null_latency: ['Latency unavailable', 'Null p95 values are not included in the latency average.', 'muted'],
    negative_cost: ['Invalid cost excluded', 'A negative cost is excluded from cost totals.', 'critical'],
    inconsistent_service_name: ['Service name normalized', 'Payments-API is grouped under payments-api; the original label is preserved.', 'warning'],
    possible_mislabeled_service: ['Possible service mismatch', 'The October 19 record remains under payments-api pending verification.', 'warning'],
  };
  return <section className="panel quality-panel" id="quality">
    <div className="panel-heading"><div className="panel-title-icon"><span className="chart-icon warning-icon"><ShieldAlert size={17} /></span><div><h2>Data quality</h2><p>Signals found in the selected data</p></div></div><span className="issue-count">{issues.reduce((sum, issue) => sum + issue.count, 0)} signals</span></div>
    {issues.length === 0 ? <div className="quality-clear"><span className="clear-icon"><Check size={15} /></span>No data-quality issues in this selection.</div> : <div className="quality-list">{issues.map((issue) => {
      const [title, description, severity] = descriptions[issue.type] || ['Data issue', issue.message, 'muted'];
      return <div className="quality-item" key={issue.type}><span className={`quality-indicator ${severity}`}><AlertTriangle size={15} /></span><div className="quality-copy"><b>{title}<span className="quality-count">{issue.count}</span></b><p>{description}</p>
        {issue.records?.map((record, index) => <small className="quality-record" key={`${record.date}-${index}`}>{record.date} · {record.originalService || record.service} {record.region ? `· ${record.region}` : ''}{record.cost_usd != null ? ` · ${moneyFormat.format(record.cost_usd)}` : ''}{record.requests != null ? ` · ${numberFormat.format(record.requests)} requests` : ''}</small>)}
      </div><span className={`severity-label ${severity}`}>{severity === 'critical' ? 'Action needed' : severity === 'warning' ? 'Review' : 'Info'}</span></div>;
    })}</div>}
  </section>;
}

function UsageTable({ rows }) {
  return <section className="panel table-panel" id="services">
    <div className="panel-heading table-heading"><div className="panel-title-icon"><span className="chart-icon"><Server size={17} /></span><div><h2>Service usage</h2><p>Daily usage records for the current selection</p></div></div><span className="row-count">{numberFormat.format(rows.length)} records</span></div>
    <div className="table-scroll"><table><thead><tr><th>Date</th><th>Service</th><th>Region</th><th>Requests</th><th>Errors</th><th>Error rate</th><th>P95 latency</th><th>Cost</th></tr></thead><tbody>
      {rows.map((row, index) => <tr key={`${row.date}-${row.service}-${row.region}-${index}`}><td className="date-cell">{shortDate(row.date)}<small>{new Date(`${row.date}T12:00:00`).toLocaleDateString('en-US', { weekday: 'short' })}</small></td><td><span className="service-cell"><span className={`service-dot dot-${row.service.split('-')[0]}`} />{prettyService(row.service)}{row.originalService !== row.service && <span className="source-name" title={`Source label: ${row.originalService}`}>label</span>}</span></td><td className="region-cell">{row.region}</td><td>{numberFormat.format(row.requests)}</td><td>{numberFormat.format(row.errors)}</td><td><span className={`rate-pill ${row.errors / row.requests > 0.02 ? 'high' : ''}`}>{(row.errors / row.requests * 100).toFixed(2)}%</span></td><td>{row.p95_ms == null ? <span className="na-value">Not reported</span> : `${numberFormat.format(row.p95_ms)} ms`}</td><td className={row.cost_usd < 0 ? 'invalid-cost' : ''}>{moneyFormat.format(row.cost_usd)}</td></tr>)}
    </tbody></table></div>
  </section>;
}

function App() {
  const [metadata, setMetadata] = useState(null);
  const [filters, setFilters] = useState({ service: '', region: '', from: '', to: '' });
  const [rows, setRows] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loadingMetadata, setLoadingMetadata] = useState(true);
  const [loadingData, setLoadingData] = useState(false);
  const [error, setError] = useState('');
  const [metadataError, setMetadataError] = useState('');

  useEffect(() => {
    let active = true;
    getMetadata().then((data) => {
      if (!active) return;
      setMetadata(data);
      setFilters((current) => ({ ...current, from: data.dateRange.from || '', to: data.dateRange.to || '' }));
    }).catch((reason) => active && setMetadataError(reason.message)).finally(() => active && setLoadingMetadata(false));
    return () => { active = false; };
  }, []);

  const loadDashboard = useCallback(async () => {
    setLoadingData(true);
    setError('');
    try {
      const [usageResult, summaryResult] = await Promise.all([getUsage(filters), getSummary(filters)]);
      setRows(usageResult.data);
      setSummary(summaryResult);
    } catch (reason) {
      setError(reason.message || 'Could not load dashboard data.');
    } finally {
      setLoadingData(false);
    }
  }, [filters]);

  useEffect(() => {
    if (metadata) loadDashboard();
  }, [metadata, loadDashboard]);

  const daily = useMemo(() => {
    const grouped = new Map();
    rows.forEach((row) => {
      const item = grouped.get(row.date) || { date: row.date, label: shortDate(row.date), requests: 0, errors: 0 };
      item.requests += row.requests;
      item.errors += row.errors;
      grouped.set(row.date, item);
    });
    return [...grouped.values()].sort((a, b) => a.date.localeCompare(b.date));
  }, [rows]);

  const serviceData = useMemo(() => {
    const grouped = new Map();
    rows.forEach((row) => grouped.set(row.service, (grouped.get(row.service) || 0) + row.requests));
    return [...grouped.entries()].map(([service, requests]) => ({ service, label: prettyService(service), requests })).sort((a, b) => b.requests - a.requests);
  }, [rows]);

  const changeFilter = (key, value) => setFilters((current) => ({ ...current, [key]: value }));
  const clearFilters = () => setFilters((current) => ({ ...current, service: '', region: '', from: metadata?.dateRange.from || '', to: metadata?.dateRange.to || '' }));
  const hasSelection = Boolean(filters.service || filters.region || filters.from !== metadata?.dateRange.from || filters.to !== metadata?.dateRange.to);
  const formattedRange = filters.from && filters.to ? `${shortDate(filters.from)} – ${shortDate(filters.to)}, ${filters.to.slice(0, 4)}` : 'Choose a date range';

  return <div className="app-shell"><Sidebar /><main className="main-content" id="overview">
    <header className="topbar"><div className="breadcrumbs"><span>Workspace</span><span className="crumb-divider">/</span><b>Overview</b></div><div className="top-actions"><div className="live-indicator"><span />Live data</div><button className="top-icon" aria-label="Search"><Search size={17} /></button><button className="top-icon notification-button" aria-label="Notifications"><Bell size={17} /><i /></button><div className="top-avatar">SK</div></div></header>
    <div className="content-wrap">
      <section className="page-heading"><div><div className="eyebrow"><span className="eyebrow-line" />OPERATIONS CENTER</div><h1>Service overview</h1><p>Monitor usage, performance, and spend across your services.</p></div><div className="date-summary"><CalendarDays size={16} /><span>{formattedRange}</span><span className="date-caret"><ChevronDown size={14} /></span></div></section>
      <section className="filter-bar"><div className="filter-title"><SlidersHorizontal size={15} /><span>Filters</span></div>
        <SelectFilter label="Service" value={filters.service} onChange={(value) => changeFilter('service', value)} options={metadata?.services || []} allLabel="All services" />
        <SelectFilter label="Region" value={filters.region} onChange={(value) => changeFilter('region', value)} options={metadata?.regions || []} allLabel="All regions" />
        <label className="filter-control date-filter"><span>Start date</span><input type="date" value={filters.from} min={metadata?.dateRange.from} max={filters.to || metadata?.dateRange.to} onChange={(event) => changeFilter('from', event.target.value)} /></label>
        <label className="filter-control date-filter"><span>End date</span><input type="date" value={filters.to} min={filters.from || metadata?.dateRange.from} max={metadata?.dateRange.to} onChange={(event) => changeFilter('to', event.target.value)} /></label>
        {hasSelection && <button className="clear-button" onClick={clearFilters}><X size={14} />Reset</button>}
      </section>
      {metadataError && <div className="notice error-notice"><AlertTriangle size={17} /><span><b>Could not reach the API.</b> {metadataError} Make sure the backend is running on port 3001.</span><button onClick={() => window.location.reload()}>Retry</button></div>}
      {error && <div className="notice error-notice"><AlertTriangle size={17} /><span><b>Could not refresh dashboard.</b> {error}</span><button onClick={loadDashboard}>Retry</button></div>}
      {loadingMetadata || (loadingData && !summary) ? <div className="loading-state"><LoaderCircle className="spin" size={24} /><span>Loading service metrics…</span></div> : !metadataError && !error && rows.length === 0 ? <div className="empty-state"><span className="empty-state-icon"><Search size={21} /></span><h2>No records found</h2><p>Try changing the date range, service, or region filters.</p><button onClick={clearFilters}>Clear filters</button></div> : <>
        <div className={`dashboard-body ${loadingData ? 'is-refreshing' : ''}`}>
          <div className="section-caption"><span>KEY PERFORMANCE INDICATORS</span><span className="caption-line" /><span className="updated-at"><span />Updated just now</span></div>
          <section className="metrics-grid">
            <MetricCard title="Total requests" value={numberFormat.format(summary?.totalRequests || 0)} subtitle={`${numberFormat.format(summary?.recordCount || 0)} daily records`} icon={Activity} tone="blue" trend="up" trendLabel="Included in range" />
            <MetricCard title="Error rate" value={`${((summary?.errorRate || 0) * 100).toFixed(2)}%`} subtitle={`${numberFormat.format(summary?.totalErrors || 0)} total errors`} icon={AlertTriangle} tone="coral" trend={summary?.errorRate > 0.02 ? 'down' : 'up'} trendLabel={summary?.errorRate > 0.02 ? 'Above 2% threshold' : 'Within 2% threshold'} />
            <MetricCard title="Average p95 latency" value={summary?.averageP95Ms == null ? '—' : `${Math.round(summary.averageP95Ms)} ms`} subtitle="Across reported values" icon={Gauge} tone="violet" trend="up" trendLabel="Nulls excluded" />
            <MetricCard title="Total cost" value={moneyFormat.format(summary?.totalCostUsd || 0)} subtitle="Invalid negative costs excluded" icon={CircleDollarSign} tone="green" trend="up" trendLabel="USD billing total" />
          </section>
          <div className="section-caption chart-caption"><span>USAGE & PERFORMANCE</span><span className="caption-line" /><span className="range-chip"><CalendarDays size={13} />{formattedRange}</span></div>
          <section className="charts-grid" id="trends">
            <ChartCard title="Daily requests" detail="Request volume over time" icon={Activity} className="trend-card">{daily.length ? <RequestsChart data={daily} /> : <EmptyChart />}</ChartCard>
            <ChartCard title="Daily errors" detail="Failed requests over time" icon={AlertTriangle} className="trend-card">{daily.length ? <ErrorsChart data={daily} /> : <EmptyChart />}</ChartCard>
            <ChartCard title="Service comparison" detail="Total requests by service" icon={Server} className="service-chart-card" >{serviceData.length ? <ServiceChart data={serviceData} /> : <EmptyChart />}</ChartCard>
          </section>
          {summary?.dataQualityIssues && <QualityPanel issues={summary.dataQualityIssues} />}
          <UsageTable rows={rows} />
          <footer className="page-footer"><span><Sparkles size={13} />Pulse operations dashboard</span><span>Source: service usage telemetry · {metadata?.processedRecordCount ?? '—'} processed records</span></footer>
        </div>
        {loadingData && <div className="refresh-indicator"><LoaderCircle className="spin" size={14} />Refreshing</div>}
      </>}
    </div>
  </main></div>;
}

export default App;
