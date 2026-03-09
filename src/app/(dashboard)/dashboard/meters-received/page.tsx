'use client';
import { useEffect, useState, useRef } from 'react';
import { SUB_DIVISIONS, metersReceivedDB, MetersReceivedRow } from '@/lib/db';

// ── One editable row in the table ──────────────────────────────────────────────
interface DraftRow {
    id?: string;               // undefined = new unsaved row
    sNo: string;
    date: string;
    subDivision: string;
    memoNo: string;
    memoDate: string;
    lsName: string;
    staticSP: string;
    static3P: string;
    pcSP: string;
    pc3P: string;
    synced?: boolean;
    saved?: boolean;           // true = already in DB
}

function emptyDraft(): DraftRow {
    return {
        sNo: '', date: '', subDivision: SUB_DIVISIONS[0],
        memoNo: '', memoDate: '', lsName: '',
        staticSP: '', static3P: '', pcSP: '', pc3P: '',
        saved: false,
    };
}

function savedToDraft(r: MetersReceivedRow): DraftRow {
    return {
        id: r.id,
        sNo: String(r.sNo),
        date: r.date,
        subDivision: r.subDivision,
        memoNo: r.memoNo,
        memoDate: r.memoDate,
        lsName: r.lsName,
        staticSP: String(r.staticSP),
        static3P: String(r.static3P),
        pcSP: String(r.pcSP),
        pc3P: String(r.pc3P),
        synced: r.synced,
        saved: true,
    };
}

// ── Styles ─────────────────────────────────────────────────────────────────────
const thStyle: React.CSSProperties = {
    padding: '8px 6px', fontSize: 11, fontWeight: 700, textTransform: 'uppercase',
    letterSpacing: '.04em', color: '#fff', textAlign: 'center',
    whiteSpace: 'nowrap', borderRight: '1px solid rgba(255,255,255,0.15)',
    background: '#1a3c6e',
};
const thSubStyle: React.CSSProperties = {
    ...thStyle, background: '#245090', fontSize: 10,
};
const tdStyle: React.CSSProperties = {
    padding: 0, borderRight: '1px solid #dde3ed', borderBottom: '1px solid #dde3ed',
    verticalAlign: 'middle',
};
const inputStyle: React.CSSProperties = {
    width: '100%', border: 'none', outline: 'none', padding: '8px 6px',
    fontSize: 13, fontFamily: 'inherit', background: 'transparent',
    textAlign: 'center', color: '#1e293b',
};
const numInputStyle: React.CSSProperties = {
    ...inputStyle, fontWeight: 600,
};
const totalStyle: React.CSSProperties = {
    padding: '8px 6px', textAlign: 'center', fontWeight: 800,
    fontSize: 14, color: '#1565C0', background: '#f0f7ff',
    borderRight: '1px solid #dde3ed', borderBottom: '1px solid #dde3ed',
};
const selectStyle: React.CSSProperties = {
    width: '100%', border: 'none', outline: 'none', padding: '8px 4px',
    fontSize: 12, fontFamily: 'inherit', background: 'transparent',
    color: '#1e293b', cursor: 'pointer',
};

// ═══════════════════════════════════════════════════════════════════════════════
export default function MetersReceivedPage() {
    const [rows, setRows] = useState<DraftRow[]>([emptyDraft()]);
    const [isOnline, setIsOnline] = useState(true);
    const tableRef = useRef<HTMLDivElement>(null);

    // Load saved rows + add one empty row at end
    useEffect(() => {
        const saved = metersReceivedDB.getAll().map(savedToDraft);
        setRows([...saved, emptyDraft()]);

        setIsOnline(navigator.onLine);
        const onOnline = () => {
            setIsOnline(true);
            const count = metersReceivedDB.flushQueue();
            if (count > 0) {
                const fresh = metersReceivedDB.getAll().map(savedToDraft);
                setRows([...fresh, emptyDraft()]);
                alert(`✅ Synced ${count} offline record(s) successfully!`);
            }
        };
        const onOffline = () => setIsOnline(false);
        window.addEventListener('online', onOnline);
        window.addEventListener('offline', onOffline);
        return () => { window.removeEventListener('online', onOnline); window.removeEventListener('offline', onOffline); };
    }, []);

    // Update a field in a specific row
    const updateRow = (idx: number, field: keyof DraftRow, value: string) => {
        setRows(prev => {
            const copy = [...prev];
            copy[idx] = { ...copy[idx], [field]: value };
            return copy;
        });
    };

    // Save a row
    const saveRow = (idx: number) => {
        const r = rows[idx];
        const sNo = parseInt(r.sNo);
        if (!sNo || sNo <= 0) { alert('S.No must be a valid positive number'); return; }
        if (!r.date) { alert('Please select a date'); return; }

        if (r.saved && r.id) {
            // Update existing
            metersReceivedDB.update(r.id, {
                sNo,
                date: r.date,
                subDivision: r.subDivision,
                memoNo: r.memoNo,
                memoDate: r.memoDate,
                lsName: r.lsName,
                staticSP: parseInt(r.staticSP) || 0,
                static3P: parseInt(r.static3P) || 0,
                pcSP: parseInt(r.pcSP) || 0,
                pc3P: parseInt(r.pc3P) || 0,
            });
        } else {
            // Create new
            metersReceivedDB.create({
                sNo,
                date: r.date,
                subDivision: r.subDivision,
                memoNo: r.memoNo,
                memoDate: r.memoDate,
                lsName: r.lsName,
                staticSP: parseInt(r.staticSP) || 0,
                static3P: parseInt(r.static3P) || 0,
                pcSP: parseInt(r.pcSP) || 0,
                pc3P: parseInt(r.pc3P) || 0,
                createdBy: 'Admin User',
            });
        }

        // Reload
        const fresh = metersReceivedDB.getAll().map(savedToDraft);
        setRows([...fresh, emptyDraft()]);
    };

    // Delete a row
    const deleteRow = (idx: number) => {
        const r = rows[idx];
        if (r.saved && r.id) {
            if (!confirm('Delete this record?')) return;
            metersReceivedDB.delete(r.id);
            const fresh = metersReceivedDB.getAll().map(savedToDraft);
            setRows([...fresh, emptyDraft()]);
        } else {
            // Just remove the unsaved draft (if more than one empty)
            if (rows.length > 1) {
                setRows(prev => prev.filter((_, i) => i !== idx));
            }
        }
    };

    // Add a new empty row at bottom
    const addRow = () => {
        setRows(prev => [...prev, emptyDraft()]);
        // Scroll to bottom
        setTimeout(() => {
            if (tableRef.current) tableRef.current.scrollTop = tableRef.current.scrollHeight;
        }, 50);
    };

    return (
        <div style={{ padding: 14 }}>
            {/* Header bar */}
            <div className="no-print" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 }}>
                <div>
                    <h2 style={{ fontSize: 18, fontWeight: 800, color: '#1e293b', margin: 0 }}>Meters Received</h2>
                    <div style={{ fontSize: 12, color: '#64748b', marginTop: 2 }}>Enter received meter data directly in the table below</div>
                </div>
                <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                    {/* Online / Offline indicator */}
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        background: '#fff', border: '1px solid #dde3ed', padding: '5px 14px',
                        borderRadius: 20, fontSize: 12, fontWeight: 600,
                    }}>
                        <div style={{ width: 8, height: 8, borderRadius: '50%', background: isOnline ? '#2E7D32' : '#C62828' }} />
                        {isOnline ? 'Online' : 'Offline — entries will sync when connected'}
                    </div>
                    {/* Add Row */}
                    <button onClick={addRow} style={{
                        display: 'flex', alignItems: 'center', gap: 5,
                        background: '#1565C0', color: '#fff', border: 'none', borderRadius: 6,
                        padding: '7px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                    }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" /></svg>
                        Add Row
                    </button>
                    {/* Print */}
                    <button onClick={() => window.print()} style={{
                        display: 'flex', alignItems: 'center', gap: 5,
                        background: '#2E7D32', color: '#fff', border: 'none', borderRadius: 6,
                        padding: '7px 16px', fontSize: 13, fontWeight: 700, cursor: 'pointer',
                    }}>
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M19 8H5c-1.66 0-3 1.34-3 3v6h4v4h12v-4h4v-6c0-1.66-1.34-3-3-3zm-3 11H8v-5h8v5zm3-7c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm-1-9H6v4h12V3z" />
                        </svg>
                        Print Performa
                    </button>
                </div>
            </div>

            {/* Print Title (visible only in print) */}
            <div className="print-only" style={{ display: 'none', textAlign: 'center', marginBottom: 16 }}>
                <h2 style={{ fontSize: 18, fontWeight: 800 }}>Meters Received - IESCO ERP</h2>
            </div>

            {/* ═══ THE TABLE ═══ */}
            <div ref={tableRef} className="print-area" style={{
                background: '#fff', border: '1px solid #dde3ed', borderRadius: 8,
                overflow: 'auto', boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
            }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 1100 }}>
                    <thead>
                        {/* ── Main header row ── */}
                        <tr>
                            <th rowSpan={2} style={{ ...thStyle, minWidth: 55 }}>S.No</th>
                            <th rowSpan={2} className="no-print" style={{ ...thStyle, minWidth: 120 }}>Date</th>
                            <th rowSpan={2} style={{ ...thStyle, minWidth: 130 }}>Name of<br />Sub Division</th>
                            <th rowSpan={2} style={{ ...thStyle, minWidth: 80 }}>Memo<br />No</th>
                            <th rowSpan={2} className="no-print" style={{ ...thStyle, minWidth: 120 }}>Memo<br />Date</th>
                            <th rowSpan={2} className="no-print" style={{ ...thStyle, minWidth: 120 }}>LS Name</th>

                            <th colSpan={2} style={{ ...thStyle, borderBottom: '1px solid rgba(255,255,255,0.2)' }}>Static Meters</th>
                            <th colSpan={2} style={{ ...thStyle, borderBottom: '1px solid rgba(255,255,255,0.2)' }}>PC Meters</th>
                            <th colSpan={2} style={{ ...thStyle, borderBottom: '1px solid rgba(255,255,255,0.2)', background: '#0D47A1' }}>Total Received</th>

                            <th rowSpan={2} className="no-print" style={{ ...thStyle, minWidth: 65 }}>Status</th>
                            <th rowSpan={2} className="no-print" style={{ ...thStyle, minWidth: 100, borderRight: 'none' }}>Action</th>
                        </tr>
                        {/* ── Sub header row (S/P | 3/P) ── */}
                        <tr>
                            <th style={{ ...thSubStyle, minWidth: 55 }}>S/P</th>
                            <th style={{ ...thSubStyle, minWidth: 55 }}>3/P</th>
                            <th style={{ ...thSubStyle, minWidth: 55 }}>S/P</th>
                            <th style={{ ...thSubStyle, minWidth: 55 }}>3/P</th>
                            <th style={{ ...thSubStyle, minWidth: 55, background: '#1565C0' }}>S/P</th>
                            <th style={{ ...thSubStyle, minWidth: 55, background: '#1565C0' }}>3/P</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((r, idx) => {
                            const stSP = parseInt(r.staticSP) || 0;
                            const st3P = parseInt(r.static3P) || 0;
                            const pSP = parseInt(r.pcSP) || 0;
                            const p3P = parseInt(r.pc3P) || 0;
                            const totSP = stSP + pSP;
                            const tot3P = st3P + p3P;
                            const isNew = !r.saved;

                            return (
                                <tr key={r.id || `new-${idx}`} style={{ background: isNew ? '#fffde7' : idx % 2 === 0 ? '#fff' : '#fafbfd' }}>
                                    {/* S.No */}
                                    <td style={tdStyle}>
                                        <input type="number" style={numInputStyle} placeholder="—" value={r.sNo}
                                            onChange={e => updateRow(idx, 'sNo', e.target.value)} />
                                    </td>

                                    {/* Date (hidden on print) */}
                                    <td className="no-print" style={tdStyle}>
                                        <input type="date" style={inputStyle} value={r.date}
                                            onChange={e => updateRow(idx, 'date', e.target.value)} />
                                    </td>

                                    {/* Sub Division */}
                                    <td style={tdStyle}>
                                        <select style={selectStyle} value={r.subDivision}
                                            onChange={e => updateRow(idx, 'subDivision', e.target.value)}>
                                            {SUB_DIVISIONS.map(sd => <option key={sd} value={sd}>{sd}</option>)}
                                        </select>
                                    </td>

                                    {/* Memo No */}
                                    <td style={tdStyle}>
                                        <input type="text" style={inputStyle} placeholder="—" value={r.memoNo}
                                            onChange={e => updateRow(idx, 'memoNo', e.target.value)} />
                                    </td>

                                    {/* Memo Date (hidden on print) */}
                                    <td className="no-print" style={tdStyle}>
                                        <input type="date" style={inputStyle} value={r.memoDate}
                                            onChange={e => updateRow(idx, 'memoDate', e.target.value)} />
                                    </td>

                                    {/* LS Name (hidden on print) */}
                                    <td className="no-print" style={tdStyle}>
                                        <input type="text" style={inputStyle} placeholder="—" value={r.lsName}
                                            onChange={e => updateRow(idx, 'lsName', e.target.value)} />
                                    </td>

                                    {/* Static S/P */}
                                    <td style={tdStyle}>
                                        <input type="number" min="0" style={numInputStyle} placeholder="0" value={r.staticSP}
                                            onChange={e => updateRow(idx, 'staticSP', e.target.value)} />
                                    </td>
                                    {/* Static 3/P */}
                                    <td style={tdStyle}>
                                        <input type="number" min="0" style={numInputStyle} placeholder="0" value={r.static3P}
                                            onChange={e => updateRow(idx, 'static3P', e.target.value)} />
                                    </td>

                                    {/* PC S/P */}
                                    <td style={tdStyle}>
                                        <input type="number" min="0" style={numInputStyle} placeholder="0" value={r.pcSP}
                                            onChange={e => updateRow(idx, 'pcSP', e.target.value)} />
                                    </td>
                                    {/* PC 3/P */}
                                    <td style={tdStyle}>
                                        <input type="number" min="0" style={numInputStyle} placeholder="0" value={r.pc3P}
                                            onChange={e => updateRow(idx, 'pc3P', e.target.value)} />
                                    </td>

                                    {/* Total S/P (auto-calculated) */}
                                    <td style={totalStyle}>{totSP || '—'}</td>
                                    {/* Total 3/P (auto-calculated) */}
                                    <td style={totalStyle}>{tot3P || '—'}</td>

                                    {/* Sync Status (hidden on print) */}
                                    <td className="no-print" style={{ ...tdStyle, textAlign: 'center', padding: '6px 4px' }}>
                                        {r.saved ? (
                                            r.synced ? (
                                                <span style={{ background: 'rgba(46,125,50,.12)', color: '#2E7D32', padding: '2px 8px', borderRadius: 12, fontSize: 10, fontWeight: 700 }}>Synced</span>
                                            ) : (
                                                <span style={{ background: 'rgba(245,124,0,.12)', color: '#E65100', padding: '2px 8px', borderRadius: 12, fontSize: 10, fontWeight: 700 }}>Pending</span>
                                            )
                                        ) : (
                                            <span style={{ background: 'rgba(100,116,139,.1)', color: '#64748b', padding: '2px 8px', borderRadius: 12, fontSize: 10, fontWeight: 700 }}>Draft</span>
                                        )}
                                    </td>

                                    {/* Actions (hidden on print) */}
                                    <td className="no-print" style={{ ...tdStyle, textAlign: 'center', padding: '4px 6px', borderRight: 'none' }}>
                                        <div style={{ display: 'flex', gap: 4, justifyContent: 'center' }}>
                                            <button onClick={() => saveRow(idx)} title="Save" style={{
                                                width: 28, height: 28, borderRadius: 5,
                                                background: '#2E7D32', border: 'none', cursor: 'pointer',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            }}>
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z" /></svg>
                                            </button>
                                            <button onClick={() => deleteRow(idx)} title="Delete" style={{
                                                width: 28, height: 28, borderRadius: 5,
                                                background: '#C62828', border: 'none', cursor: 'pointer',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            }}>
                                                <svg width="14" height="14" viewBox="0 0 24 24" fill="#fff"><path d="M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z" /></svg>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>

            {/* Add Row button at bottom */}
            <div className="no-print" style={{ marginTop: 8, display: 'flex', justifyContent: 'center' }}>
                <button onClick={addRow} style={{
                    display: 'flex', alignItems: 'center', gap: 6,
                    background: 'transparent', border: '2px dashed #bcc5d3', borderRadius: 6,
                    padding: '8px 24px', fontSize: 13, fontWeight: 600, color: '#64748b',
                    cursor: 'pointer',
                }}>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z" /></svg>
                    Add New Row
                </button>
            </div>

            {/* Print styles */}
            <style>{`
                @media print {
                    .no-print { display: none !important; }
                    .print-only { display: block !important; }
                    .sidebar, .topbar, .main-content > *:not(.page-body) { display: none !important; }
                    .main-content { margin-left: 0 !important; }
                    .page-body { padding: 0 !important; }
                    body { background: #fff !important; }
                    .print-area { border: none !important; box-shadow: none !important; border-radius: 0 !important; }
                    .print-area input, .print-area select { border: none !important; background: transparent !important; padding: 4px 2px !important; }
                    @page { size: landscape; margin: 10mm; }
                }
            `}</style>
        </div>
    );
}
