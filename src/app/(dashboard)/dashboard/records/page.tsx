'use client';
import { useState, useEffect, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { recordsDB, MeterRecord, FAULT_TYPES, SUB_DIVISIONS } from '@/lib/db';

const FAULT_BADGE: Record<string, string> = {
    Burnt: 'badge-red', Slow: 'badge-orange', Theft: 'badge-red', Missing: 'badge-purple',
    Mismatch: 'badge-yellow', EOL: 'badge-teal', Damaged: 'badge-gray',
    'EPROM Damage': 'badge-blue', Other: 'badge-gray',
};

export default function RecordsPage() {
    const router = useRouter();
    const { user, isAdmin } = useAuth();
    const searchParams = useSearchParams();

    const [records, setRecords] = useState<MeterRecord[]>([]);
    const [filtered, setFiltered] = useState<MeterRecord[]>([]);
    const [search, setSearch] = useState('');
    const [filterSub, setFilterSub] = useState('');
    const [filterFault, setFilterFault] = useState('');
    const [filterType, setFilterType] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [page, setPage] = useState(1);
    const [delId, setDelId] = useState<string | null>(null);
    const [viewRec, setViewRec] = useState<MeterRecord | null>(null);
    const [showImport, setShowImport] = useState(false);
    const fileRef = useRef<HTMLInputElement>(null);
    const PER_PAGE = 15;

    const load = () => { const r = recordsDB.getAll(); setRecords(r); };
    useEffect(() => { load(); if (searchParams.get('import')) setShowImport(true); }, []);

    useEffect(() => {
        let res = [...records];
        if (search) {
            const q = search.toLowerCase();
            res = res.filter(r =>
                r.consumerName.toLowerCase().includes(q) ||
                r.meterNo.toLowerCase().includes(q) ||
                r.acNo.includes(q) ||
                r.sNo.includes(q) ||
                r.mcoNo.toLowerCase().includes(q)
            );
        }
        if (filterSub) res = res.filter(r => r.subDivision === filterSub);
        if (filterFault) res = res.filter(r => r.faultType === filterFault);
        if (filterType) res = res.filter(r => r.meterType === filterType);
        if (dateFrom) res = res.filter(r => r.date >= dateFrom);
        if (dateTo) res = res.filter(r => r.date <= dateTo);
        setFiltered(res);
        setPage(1);
    }, [records, search, filterSub, filterFault, filterType, dateFrom, dateTo]);

    const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    const totalPages = Math.ceil(filtered.length / PER_PAGE);

    const handleDelete = () => {
        if (!delId) return;
        recordsDB.delete(delId, user?.name || '');
        setDelId(null);
        load();
    };

    const handleExportCSV = () => {
        const headers = ['S.No', 'Type', 'Sub Division', 'A/C No', 'Consumer', 'Tariff', 'Meter No', 'Make', 'MCO No', 'Date', 'Fault', 'Status', 'Units Recovered', 'Remarks'];
        const rows = filtered.map(r => [
            r.sNo, r.meterType === '3phase' ? '3-Phase' : '1-Phase', r.subDivision,
            r.acNo, r.consumerName, r.tariff, r.meterNo, r.make, r.mcoNo, r.date,
            r.faultType, r.meterStatus,
            r.meterType === '3phase' ? r.readings3Phase?.recoveredTotal || 0 : r.readings1Phase?.difference || 0,
            r.technicalRemarks
        ]);
        const csv = [headers, ...rows].map(r => r.map((v: any) => `"${v}"`).join(',')).join('\n');
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
        a.download = `meter_records_${new Date().toISOString().split('T')[0]}.csv`;
        a.click();
    };

    const handleImportCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;
        alert('Import parsed! (In production this would parse Excel/CSV and bulk-insert records.)');
        setShowImport(false);
    };

    const clearFilters = () => { setSearch(''); setFilterSub(''); setFilterFault(''); setFilterType(''); setDateFrom(''); setDateTo(''); };

    return (
        <div>
            {/* Header */}
            <div className="section-head">
                <div>
                    <h2>🗄️ Meter Records</h2>
                    <span className="sub">{filtered.length} of {records.length} records</span>
                </div>
                <div style={{ display: 'flex', gap: 10 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => setShowImport(true)}>📤 Import</button>
                    <button className="btn btn-ghost btn-sm" onClick={handleExportCSV}>📥 Export CSV</button>
                    <button className="btn btn-primary btn-sm" onClick={() => router.push('/dashboard/entry')}>➕ New Entry</button>
                </div>
            </div>

            {/* Filters */}
            <div className="card" style={{ marginBottom: 16, padding: 16 }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr 1fr auto', gap: 10, alignItems: 'flex-end' }}>
                    <div className="form-group">
                        <label className="form-label">Search</label>
                        <input className="form-input" placeholder="Name, Meter No, A/C No..." value={search} onChange={e => setSearch(e.target.value)} />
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
                        <select className="form-select" value={filterType} onChange={e => setFilterType(e.target.value)}>
                            <option value="">All Types</option>
                            <option value="3phase">3-Phase</option>
                            <option value="1phase">1-Phase</option>
                        </select>
                    </div>
                    <div className="form-group">
                        <label className="form-label">From Date</label>
                        <input className="form-input" type="date" value={dateFrom} onChange={e => setDateFrom(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">To Date</label>
                        <input className="form-input" type="date" value={dateTo} onChange={e => setDateTo(e.target.value)} />
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={clearFilters} style={{ height: 40 }}>Clear</button>
                </div>
            </div>

            {/* Table */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>S.No</th>
                                <th>Type</th>
                                <th>A/C No</th>
                                <th>Consumer Name</th>
                                <th>Sub Division</th>
                                <th>Meter No</th>
                                <th>Date</th>
                                <th>Fault</th>
                                <th>Units Rec.</th>
                                <th>By</th>
                                <th>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paged.map(r => (
                                <tr key={r.id}>
                                    <td><strong>{r.sNo}</strong></td>
                                    <td>
                                        <span className={`badge ${r.meterType === '3phase' ? 'badge-blue' : 'badge-green'}`}>
                                            {r.meterType === '3phase' ? '3-Ph' : '1-Ph'}
                                        </span>
                                    </td>
                                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.acNo}</td>
                                    <td><strong>{r.consumerName}</strong></td>
                                    <td style={{ fontSize: 12 }}>{r.subDivision.replace('Sub Division ', 'SD-')}</td>
                                    <td style={{ fontFamily: 'monospace', fontSize: 12 }}>{r.meterNo}</td>
                                    <td>{new Date(r.date).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}</td>
                                    <td><span className={`badge ${FAULT_BADGE[r.faultType] || 'badge-gray'}`}>{r.faultType}</span></td>
                                    <td style={{ fontWeight: 700, color: 'var(--accent)' }}>
                                        {r.meterType === '3phase'
                                            ? (r.readings3Phase?.recoveredTotal || 0).toLocaleString()
                                            : (r.readings1Phase?.difference || 0).toLocaleString()}
                                    </td>
                                    <td style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.createdBy?.split(' ')[0]}</td>
                                    <td>
                                        <div style={{ display: 'flex', gap: 6 }}>
                                            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setViewRec(r)} title="View">👁️</button>
                                            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => router.push(`/dashboard/entry?edit=${r.id}`)} title="Edit">✏️</button>
                                            <button className="btn btn-ghost btn-icon btn-sm" onClick={() => router.push(`/dashboard/print?id=${r.id}`)} title="Print">🖨️</button>
                                            {isAdmin && (
                                                <button className="btn btn-danger btn-icon btn-sm" onClick={() => setDelId(r.id)} title="Delete">🗑️</button>
                                            )}
                                        </div>
                                    </td>
                                </tr>
                            ))}
                            {paged.length === 0 && (
                                <tr><td colSpan={11} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No records found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

                {/* Pagination */}
                {totalPages > 1 && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px 20px', borderTop: '1px solid var(--border)' }}>
                        <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                            Showing {(page - 1) * PER_PAGE + 1}–{Math.min(page * PER_PAGE, filtered.length)} of {filtered.length}
                        </span>
                        <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-ghost btn-sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>‹ Prev</button>
                            {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => i + 1).map(p => (
                                <button key={p} className={`btn btn-sm ${p === page ? 'btn-primary' : 'btn-ghost'}`} onClick={() => setPage(p)}>{p}</button>
                            ))}
                            <button className="btn btn-ghost btn-sm" disabled={page === totalPages} onClick={() => setPage(p => p + 1)}>Next ›</button>
                        </div>
                    </div>
                )}
            </div>

            {/* View Modal */}
            {viewRec && (
                <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setViewRec(null)}>
                    <div className="modal-box modal-xl">
                        <div className="modal-header">
                            <h2>📄 Record — {viewRec.consumerName}</h2>
                            <button className="btn btn-ghost btn-sm" onClick={() => setViewRec(null)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                                {[
                                    ['S. No', viewRec.sNo], ['Type', viewRec.meterType === '3phase' ? '3-Phase Static' : '1-Phase Static'],
                                    ['Sub Division', viewRec.subDivision], ['A/C No', viewRec.acNo],
                                    ['Consumer Name', viewRec.consumerName], ['Tariff', viewRec.tariff],
                                    ['Meter No', viewRec.meterNo], ['Make', viewRec.make],
                                    ['MCO No', viewRec.mcoNo], ['Date', viewRec.date],
                                    ['Fault Type', viewRec.faultType], ['Meter Status', viewRec.meterStatus],
                                ].map(([k, v]) => (
                                    <div key={k} style={{ background: 'var(--bg-hover)', padding: '10px 14px', borderRadius: 8 }}>
                                        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>{k}</div>
                                        <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>{v}</div>
                                    </div>
                                ))}
                            </div>
                            {viewRec.technicalRemarks && (
                                <div style={{ background: 'var(--bg-hover)', padding: '12px 14px', borderRadius: 8, marginTop: 12 }}>
                                    <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 4 }}>Technical Remarks</div>
                                    <div style={{ fontSize: 14, color: 'var(--text-primary)' }}>{viewRec.technicalRemarks}</div>
                                </div>
                            )}
                            {viewRec.meterType === '3phase' && viewRec.readings3Phase && (
                                <div style={{ marginTop: 16, border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
                                    <div style={{ background: 'var(--bg-hover)', padding: '10px 14px', fontWeight: 700, fontSize: 13 }}>⚡ 3-Phase Readings</div>
                                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 0 }}>
                                        {[
                                            ['MCO Peak kWh', viewRec.readings3Phase.mcoPeakKwh],
                                            ['MCO Off-Peak kWh', viewRec.readings3Phase.mcoOffPeakKwh],
                                            ['Meter Peak kWh', viewRec.readings3Phase.meterPeakKwh],
                                            ['Meter Off-Peak kWh', viewRec.readings3Phase.meterOffPeakKwh],
                                            ['Recovered Peak', viewRec.readings3Phase.recoveredPeak],
                                            ['Recovered Off-Peak', viewRec.readings3Phase.recoveredOffPeak],
                                        ].map(([k, v]) => (
                                            <div key={String(k)} style={{ padding: '10px 14px', borderBottom: '1px solid var(--border)', borderRight: '1px solid var(--border)' }}>
                                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{k}</div>
                                                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--accent)' }}>{Number(v).toLocaleString()}</div>
                                            </div>
                                        ))}
                                        <div style={{ padding: '10px 14px', background: 'var(--accent-soft)', gridColumn: '1/-1' }}>
                                            <div style={{ fontSize: 11, color: 'var(--accent)' }}>TOTAL UNITS RECOVERED</div>
                                            <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--accent)' }}>{viewRec.readings3Phase.recoveredTotal.toLocaleString()} kWh</div>
                                        </div>
                                    </div>
                                </div>
                            )}
                            {viewRec.meterType === '1phase' && viewRec.readings1Phase && (
                                <div style={{ marginTop: 16, border: '1px solid var(--border)', borderRadius: 10, overflow: 'hidden' }}>
                                    <div style={{ background: 'var(--bg-hover)', padding: '10px 14px', fontWeight: 700, fontSize: 13 }}>⚡ 1-Phase Readings</div>
                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr' }}>
                                        {[
                                            ['Reading on MCO', viewRec.readings1Phase.readingOnMCO],
                                            ['Reading on Meter', viewRec.readings1Phase.readingOnMeter],
                                        ].map(([k, v]) => (
                                            <div key={String(k)} style={{ padding: '10px 14px', borderRight: '1px solid var(--border)' }}>
                                                <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{k}</div>
                                                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{Number(v).toLocaleString()}</div>
                                            </div>
                                        ))}
                                        <div style={{ padding: '10px 14px', background: 'var(--accent-soft)' }}>
                                            <div style={{ fontSize: 11, color: 'var(--accent)' }}>DIFFERENCE / UNITS RECOVERED</div>
                                            <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--accent)' }}>{viewRec.readings1Phase.difference.toLocaleString()} kWh</div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-ghost" onClick={() => router.push(`/dashboard/print?id=${viewRec.id}`)}>🖨️ Print</button>
                            <button className="btn btn-primary" onClick={() => router.push(`/dashboard/entry?edit=${viewRec.id}`)}>✏️ Edit</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirm */}
            {delId && (
                <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setDelId(null)}>
                    <div className="modal-box" style={{ maxWidth: 420 }}>
                        <div className="modal-header">
                            <h2 style={{ color: 'var(--danger)' }}>⚠️ Confirm Delete</h2>
                            <button className="btn btn-ghost btn-sm" onClick={() => setDelId(null)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <p style={{ color: 'var(--text-secondary)' }}>Are you sure you want to delete this record? This action cannot be undone.</p>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-ghost" onClick={() => setDelId(null)}>Cancel</button>
                            <button className="btn btn-danger" onClick={handleDelete}>🗑️ Delete</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Import Modal */}
            {showImport && (
                <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowImport(false)}>
                    <div className="modal-box">
                        <div className="modal-header">
                            <h2>📤 Import Data</h2>
                            <button className="btn btn-ghost btn-sm" onClick={() => setShowImport(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <div style={{
                                border: '2px dashed var(--border)', borderRadius: 12, padding: 40,
                                textAlign: 'center', cursor: 'pointer', transition: 'border-color 0.2s',
                            }}
                                onMouseEnter={e => (e.currentTarget.style.borderColor = 'var(--accent)')}
                                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
                                onClick={() => fileRef.current?.click()}
                            >
                                <div style={{ fontSize: 48, marginBottom: 12 }}>☁️</div>
                                <p style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>Drag & Drop Excel / CSV file here</p>
                                <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 16 }}>or click to browse</p>
                                <button className="btn btn-primary" onClick={e => { e.stopPropagation(); fileRef.current?.click(); }}>Browse File</button>
                                <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" onChange={handleImportCSV} style={{ display: 'none' }} />
                                <p style={{ marginTop: 16, fontSize: 12, color: 'var(--text-muted)' }}>
                                    Supports .xlsx, .xls, .csv — Historical data up to 16 years
                                </p>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
