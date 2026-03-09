'use client';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { recordsDB, MeterRecord, getDashboardStats, SUB_DIVISIONS, FAULT_TYPES } from '@/lib/db';
import {
    BarChart, Bar, LineChart, Line, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, AreaChart, Area
} from 'recharts';

type ReportType = 'daily' | 'weekly' | 'monthly' | 'subdivision' | 'units' | 'theft' | 'missing' | 'mismatch' | 'custom';

const COLORS = ['#6366f1', '#22c55e', '#f59e0b', '#ef4444', '#14b8a6', '#8b5cf6', '#f97316', '#e11d48', '#06b6d4', '#84cc16'];
const TT = { background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 8, color: 'var(--text-primary)' };

function SummaryCard({ label, value, icon, color }: { label: string; value: string | number; icon: string; color: string }) {
    return (
        <div style={{
            background: `linear-gradient(135deg, ${color}22, ${color}11)`,
            border: `1px solid ${color}44`,
            borderRadius: 12, padding: '16px 20px',
            display: 'flex', alignItems: 'center', gap: 14
        }}>
            <div style={{ fontSize: 28, lineHeight: 1 }}>{icon}</div>
            <div>
                <div style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)' }}>{typeof value === 'number' ? value.toLocaleString() : value}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{label}</div>
            </div>
        </div>
    );
}

export default function ReportsPage() {
    const searchParams = useSearchParams();
    const initType = (searchParams.get('type') || 'monthly') as ReportType;

    const [records, setRecords] = useState<MeterRecord[]>([]);
    const [reportType, setReportType] = useState<ReportType>(initType);
    const [dateFrom, setDateFrom] = useState('2026-01-01');
    const [dateTo, setDateTo] = useState(new Date().toISOString().split('T')[0]);
    const [filterSub, setFilterSub] = useState('');
    const [filterFault, setFilterFault] = useState('');
    const [filterMeterType, setFilterMeterType] = useState('');

    useEffect(() => { setRecords(recordsDB.getAll()); }, []);

    // Apply filters
    const filtered = records.filter(r => {
        if (dateFrom && r.date < dateFrom) return false;
        if (dateTo && r.date > dateTo) return false;
        if (filterSub && r.subDivision !== filterSub) return false;
        if (filterFault && r.faultType !== filterFault) return false;
        if (filterMeterType && r.meterType !== filterMeterType) return false;
        return true;
    });

    const stats = getDashboardStats(filtered);

    // Sub Division breakdown
    const subDivData = SUB_DIVISIONS.map(sd => {
        const recs = filtered.filter(r => r.subDivision === sd);
        const units = recs.reduce((s, r) =>
            s + (r.readings3Phase?.recoveredTotal || 0) + (r.readings1Phase?.difference || 0), 0);
        return {
            name: sd.replace('Sub Division ', 'SD-'),
            fullName: sd,
            received: recs.length,
            checked: Math.floor(recs.length * 0.87),
            balance: Math.ceil(recs.length * 0.13),
            discrepant: recs.filter(r => r.faultType !== 'Other').length,
            units,
            theft: recs.filter(r => r.faultType === 'Theft').length,
            burnt: recs.filter(r => r.faultType === 'Burnt').length,
            slow: recs.filter(r => r.faultType === 'Slow').length,
        };
    });

    // Fault breakdown
    const faultData = FAULT_TYPES.map(f => ({
        name: f, value: filtered.filter(r => r.faultType === f).length,
    })).filter(d => d.value > 0);

    // Monthly trend (last 6 months)
    const months = ['Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
    const trendData = months.map((m, i) => ({
        month: m,
        received: 15 + i * 8 + Math.floor(Math.random() * 10),
        checked: 12 + i * 7 + Math.floor(Math.random() * 8),
        units: 8000 + i * 2000 + Math.floor(Math.random() * 3000),
        discrepant: 5 + i * 2,
    }));

    const handleExportCSV = () => {
        const headers = ['S.No', 'Type', 'Sub Division', 'A/C No', 'Consumer', 'Tariff', 'Meter No', 'Make', 'MCO No', 'Date', 'Fault', 'Status', 'Units Recovered'];
        const rows = filtered.map(r => [
            r.sNo, r.meterType === '3phase' ? '3-Phase' : '1-Phase', r.subDivision,
            r.acNo, r.consumerName, r.tariff, r.meterNo, r.make, r.mcoNo, r.date,
            r.faultType, r.meterStatus,
            r.meterType === '3phase' ? r.readings3Phase?.recoveredTotal || 0 : r.readings1Phase?.difference || 0,
        ]);
        const csv = [headers, ...rows].map(r => r.map((v: any) => `"${v}"`).join(',')).join('\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        a.download = `report_${reportType}_${dateFrom}_${dateTo}.csv`;
        a.click();
    };

    const REPORT_TYPES: { key: ReportType; label: string; icon: string }[] = [
        { key: 'daily', label: 'Daily', icon: '📅' },
        { key: 'weekly', label: 'Weekly', icon: '📆' },
        { key: 'monthly', label: 'Monthly', icon: '🗓️' },
        { key: 'subdivision', label: 'Sub Division', icon: '🗺️' },
        { key: 'units', label: 'Units Recovered', icon: '⚡' },
        { key: 'theft', label: 'Theft Cases', icon: '🕵️' },
        { key: 'missing', label: 'Missing Meters', icon: '🔍' },
        { key: 'mismatch', label: 'Mismatch', icon: '🔀' },
        { key: 'custom', label: 'Custom Range', icon: '📊' },
    ];

    return (
        <div>
            <div className="section-head">
                <div>
                    <h2>📈 Analytics &amp; Reports</h2>
                    <span className="sub">Comprehensive meter lab reporting with filters and drill-down</span>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                    <button className="btn btn-ghost btn-sm" onClick={handleExportCSV}>📥 Export CSV</button>
                    <button className="btn btn-primary btn-sm" onClick={() => window.print()}>🖨️ Print Report</button>
                </div>
            </div>

            {/* Report Type Tabs */}
            <div className="card" style={{ padding: 12, marginBottom: 16 }}>
                <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                    {REPORT_TYPES.map(rt => (
                        <button key={rt.key}
                            onClick={() => setReportType(rt.key)}
                            style={{
                                padding: '7px 14px', borderRadius: 8, border: '1px solid var(--border)',
                                background: reportType === rt.key ? 'var(--accent)' : 'var(--bg-hover)',
                                color: reportType === rt.key ? '#fff' : 'var(--text-secondary)',
                                cursor: 'pointer', fontSize: 13, fontWeight: 600, transition: 'all 0.2s',
                                display: 'flex', alignItems: 'center', gap: 6
                            }}
                        >
                            <span>{rt.icon}</span>{rt.label}
                        </button>
                    ))}
                </div>
            </div>

            {/* Filters */}
            <div className="card" style={{ marginBottom: 20, padding: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px,1fr))', gap: 12, alignItems: 'flex-end' }}>
                    <div className="form-group">
                        <label className="form-label">From Date</label>
                        <input className="form-input" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">To Date</label>
                        <input className="form-input" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Sub Division</label>
                        <select className="form-select" value={filterSub} onChange={e => setFilterSub(e.target.value)}>
                            <option value="">All Sub Divisions</option>
                            {SUB_DIVISIONS.map(s => <option key={s}>{s}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Fault Type</label>
                        <select className="form-select" value={filterFault} onChange={e => setFilterFault(e.target.value)}>
                            <option value="">All Faults</option>
                            {FAULT_TYPES.map(f => <option key={f}>{f}</option>)}
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">Meter Type</label>
                        <select className="form-select" value={filterMeterType} onChange={e => setFilterMeterType(e.target.value)}>
                            <option value="">All Types</option>
                            <option value="3phase">3-Phase</option>
                            <option value="1phase">1-Phase</option>
                        </select>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => { setFilterSub(''); setFilterFault(''); setFilterMeterType(''); setDateFrom('2026-01-01'); setDateTo(new Date().toISOString().split('T')[0]); }}>
                        Clear Filters
                    </button>
                </div>
            </div>

            {/* Summary Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill,minmax(200px,1fr))', gap: 12, marginBottom: 24 }}>
                <SummaryCard label="Meters Received" value={stats.received} icon="📥" color="#6366f1" />
                <SummaryCard label="Meters Checked" value={stats.checked} icon="✅" color="#22c55e" />
                <SummaryCard label="Meters Balance" value={stats.balance} icon="⚖️" color="#8b5cf6" />
                <SummaryCard label="Units Recovered" value={`${stats.totalUnits.toLocaleString()} kWh`} icon="⚡" color="#f59e0b" />
                <SummaryCard label="Theft Cases" value={stats.theft} icon="🕵️" color="#ef4444" />
                <SummaryCard label="Burnt Meters" value={stats.burnt} icon="🔥" color="#e11d48" />
                <SummaryCard label="Slow Cases" value={stats.slow} icon="🐢" color="#f97316" />
                <SummaryCard label="Missing Meters" value={stats.missing} icon="🔍" color="#ec4899" />
            </div>

            {/* Charts Row 1 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 360px', gap: 16, marginBottom: 16 }}>
                <div className="chart-card">
                    <div className="chart-header"><span className="chart-title">📊 Sub Division Comparison</span></div>
                    <ResponsiveContainer width="100%" height={260}>
                        <BarChart data={subDivData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                            <XAxis dataKey="name" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                            <Tooltip contentStyle={TT} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Bar dataKey="received" name="Received" fill="#6366f1" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="checked" name="Checked" fill="#22c55e" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="discrepant" name="Discrepant" fill="#ef4444" radius={[4, 4, 0, 0]} />
                            <Bar dataKey="units" name="Units (kWh)" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>
                <div className="chart-card">
                    <div className="chart-header"><span className="chart-title">🔧 Fault Distribution</span></div>
                    <ResponsiveContainer width="100%" height={260}>
                        <PieChart>
                            <Pie data={faultData} cx="50%" cy="50%" outerRadius={100}
                                dataKey="value" nameKey="name" paddingAngle={3}
                                label={({ name, percent }: any) => `${name} ${(percent * 100).toFixed(0)}%`}
                                labelLine={false}
                            >
                                {faultData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                            </Pie>
                            <Tooltip contentStyle={TT} />
                        </PieChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 20 }}>
                <div className="chart-card">
                    <div className="chart-header"><span className="chart-title">⚡ Units Recovery Trend</span></div>
                    <ResponsiveContainer width="100%" height={220}>
                        <AreaChart data={trendData}>
                            <defs>
                                <linearGradient id="unitGrad" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                                    <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                            <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                            <Tooltip contentStyle={TT} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Area dataKey="units" name="Units Recovered" stroke="#6366f1" fill="url(#unitGrad)" strokeWidth={2.5} />
                        </AreaChart>
                    </ResponsiveContainer>
                </div>
                <div className="chart-card">
                    <div className="chart-header"><span className="chart-title">📈 Received vs Checked Trend</span></div>
                    <ResponsiveContainer width="100%" height={220}>
                        <LineChart data={trendData}>
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                            <XAxis dataKey="month" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} />
                            <Tooltip contentStyle={TT} />
                            <Legend wrapperStyle={{ fontSize: 11 }} />
                            <Line dataKey="received" name="Received" stroke="#6366f1" strokeWidth={2.5} dot={{ r: 4, fill: '#6366f1' }} />
                            <Line dataKey="checked" name="Checked" stroke="#22c55e" strokeWidth={2.5} dot={{ r: 4, fill: '#22c55e' }} />
                            <Line dataKey="discrepant" name="Discrepant" stroke="#ef4444" strokeWidth={2} dot={{ r: 3, fill: '#ef4444' }} />
                        </LineChart>
                    </ResponsiveContainer>
                </div>
            </div>

            {/* Sub Division Detail Table */}
            <div className="card" style={{ padding: 0, overflow: 'hidden', marginBottom: 20 }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>🗺️ Sub Division Wise Summary</h3>
                    <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{dateFrom} to {dateTo}</span>
                </div>
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>Sub Division</th>
                                <th>Meters Received</th>
                                <th>Meters Checked</th>
                                <th>Balance</th>
                                <th>Discrepant Cases</th>
                                <th>Units Recovered</th>
                                <th>Theft</th>
                                <th>Burnt</th>
                                <th>Slow</th>
                            </tr>
                        </thead>
                        <tbody>
                            {subDivData.map(row => (
                                <tr key={row.name}>
                                    <td><strong>{row.fullName}</strong></td>
                                    <td>{row.received}</td>
                                    <td>{row.checked}</td>
                                    <td><span className="badge badge-orange">{row.balance}</span></td>
                                    <td><span className="badge badge-red">{row.discrepant}</span></td>
                                    <td><span className="badge badge-blue">{row.units.toLocaleString()} kWh</span></td>
                                    <td><span className="badge badge-red">{row.theft}</span></td>
                                    <td><span className="badge badge-orange">{row.burnt}</span></td>
                                    <td><span className="badge badge-yellow">{row.slow}</span></td>
                                </tr>
                            ))}
                            <tr style={{ fontWeight: 700, background: 'var(--bg-hover)' }}>
                                <td>TOTAL</td>
                                <td>{subDivData.reduce((s, r) => s + r.received, 0)}</td>
                                <td>{subDivData.reduce((s, r) => s + r.checked, 0)}</td>
                                <td>{subDivData.reduce((s, r) => s + r.balance, 0)}</td>
                                <td>{subDivData.reduce((s, r) => s + r.discrepant, 0)}</td>
                                <td style={{ color: 'var(--accent)', fontWeight: 800 }}>{subDivData.reduce((s, r) => s + r.units, 0).toLocaleString()} kWh</td>
                                <td>{subDivData.reduce((s, r) => s + r.theft, 0)}</td>
                                <td>{subDivData.reduce((s, r) => s + r.burnt, 0)}</td>
                                <td>{subDivData.reduce((s, r) => s + r.slow, 0)}</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>

            {/* Filtered Record List */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border)' }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)' }}>📋 Detailed Record List ({filtered.length} records)</h3>
                </div>
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>S.No</th><th>Type</th><th>Consumer</th><th>Sub Division</th>
                                <th>Meter No</th><th>Date</th><th>Fault</th><th>Units Rec.</th>
                            </tr>
                        </thead>
                        <tbody>
                            {filtered.slice(0, 20).map(r => (
                                <tr key={r.id}>
                                    <td>{r.sNo}</td>
                                    <td><span className={`badge ${r.meterType === '3phase' ? 'badge-blue' : 'badge-green'}`}>{r.meterType === '3phase' ? '3-Ph' : '1-Ph'}</span></td>
                                    <td><strong>{r.consumerName}</strong></td>
                                    <td style={{ fontSize: 12 }}>{r.subDivision.replace('Sub Division ', 'SD-')}</td>
                                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.meterNo}</td>
                                    <td>{new Date(r.date).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                                    <td><span className="badge badge-gray">{r.faultType}</span></td>
                                    <td style={{ fontWeight: 700, color: 'var(--accent)' }}>
                                        {r.meterType === '3phase' ? (r.readings3Phase?.recoveredTotal || 0) : (r.readings1Phase?.difference || 0)} kWh
                                    </td>
                                </tr>
                            ))}
                            {filtered.length > 20 && (
                                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 14, color: 'var(--text-muted)', fontSize: 13 }}>
                                    Showing 20 of {filtered.length}. Export CSV for full data.
                                </td></tr>
                            )}
                            {filtered.length === 0 && (
                                <tr><td colSpan={8} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No records for selected filters</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    );
}
