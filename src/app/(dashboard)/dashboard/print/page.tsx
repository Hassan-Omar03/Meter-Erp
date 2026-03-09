'use client';
import { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import { recordsDB, MeterRecord, SUB_DIVISIONS } from '@/lib/db';

export default function PrintPerformaPage() {
    const searchParams = useSearchParams();
    const recordId = searchParams.get('id');

    const [records, setRecords] = useState<MeterRecord[]>([]);
    const [selectedId, setSelectedId] = useState(recordId || '');
    const [record, setRecord] = useState<MeterRecord | null>(null);
    const [printDate, setPrintDate] = useState(new Date().toLocaleDateString('en-PK', {
        day: '2-digit', month: 'long', year: 'numeric'
    }));

    useEffect(() => {
        const all = recordsDB.getAll();
        setRecords(all);
        if (recordId) {
            const r = all.find(r => r.id === recordId);
            if (r) setRecord(r);
        }
    }, [recordId]);

    useEffect(() => {
        if (selectedId) {
            const r = records.find(r => r.id === selectedId);
            setRecord(r || null);
        }
    }, [selectedId, records]);

    const handlePrint = () => window.print();

    const is3Phase = record?.meterType === '3phase';

    return (
        <div>
            {/* Controls (hidden on print) */}
            <div className="no-print">
                <div className="section-head">
                    <div>
                        <h2>🖨️ Printable Performa</h2>
                        <span className="sub">Official lab format — matches current Word performa layout</span>
                    </div>
                    <button className="btn btn-primary" onClick={handlePrint} disabled={!record}>
                        🖨️ Print / Save PDF
                    </button>
                </div>

                <div className="card" style={{ padding: 16, marginBottom: 20 }}>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: 12, alignItems: 'flex-end' }}>
                        <div className="form-group">
                            <label className="form-label">Select Record to Print</label>
                            <select className="form-select" value={selectedId} onChange={e => setSelectedId(e.target.value)}>
                                <option value="">— Select a record —</option>
                                {records.map(r => (
                                    <option key={r.id} value={r.id}>
                                        [{r.sNo}] {r.consumerName} | {r.meterNo} | {r.date} | {r.meterType === '3phase' ? '3-Phase' : '1-Phase'}
                                    </option>
                                ))}
                            </select>
                        </div>
                        <button className="btn btn-ghost" onClick={() => { setSelectedId(''); setRecord(null); }}>Clear</button>
                    </div>
                </div>

                {!record && (
                    <div style={{
                        textAlign: 'center', padding: 60,
                        background: 'var(--bg-card)', borderRadius: 12, border: '1px solid var(--border)',
                        color: 'var(--text-muted)'
                    }}>
                        <div style={{ fontSize: 48, marginBottom: 16 }}>🖨️</div>
                        <p style={{ fontSize: 16, fontWeight: 600, color: 'var(--text-secondary)' }}>Select a record above to preview the printable performa</p>
                        <p style={{ fontSize: 13, marginTop: 8 }}>The print layout matches your current official Word format</p>
                    </div>
                )}
            </div>

            {/* ── PRINT AREA ── */}
            {record && (
                <div id="print-area" style={{
                    background: '#fff',
                    color: '#000',
                    fontFamily: 'Arial, sans-serif',
                    padding: '20px',
                    maxWidth: '800px',
                    margin: '0 auto',
                    border: '1px solid #ccc',
                    borderRadius: 8,
                }}>
                    {/* Header */}
                    <div style={{ textAlign: 'center', borderBottom: '3px double #000', paddingBottom: 12, marginBottom: 16 }}>
                        <div style={{ fontSize: 13, fontWeight: 700, letterSpacing: 1, textTransform: 'uppercase' }}>
                            ELECTRICITY DEPARTMENT — METER &amp; TESTING LAB
                        </div>
                        <div style={{ fontSize: 19, fontWeight: 900, marginTop: 4, letterSpacing: 2, textTransform: 'uppercase' }}>
                            {is3Phase ? '3-PHASE STATIC METER DATA RETRIEVAL' : 'SINGLE PHASE STATIC METER DATA RETRIEVAL'}
                        </div>
                        <div style={{ fontSize: 11, marginTop: 6, color: '#444' }}>
                            Official Performa — For Internal Use Only
                        </div>
                    </div>

                    {/* Basic Info Table */}
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16, fontSize: 13 }}>
                        <tbody>
                            <tr>
                                <td style={tdL}>S. No:</td>
                                <td style={tdV}><strong>{record.sNo}</strong></td>
                                <td style={tdL}>Date:</td>
                                <td style={tdV}>{record.date}</td>
                            </tr>
                            <tr>
                                <td style={tdL}>Sub Division:</td>
                                <td style={tdV}>{record.subDivision}</td>
                                <td style={tdL}>MCO No:</td>
                                <td style={tdV}>{record.mcoNo}</td>
                            </tr>
                            <tr>
                                <td style={tdL}>A/C No:</td>
                                <td style={{ ...tdV, fontFamily: 'monospace', fontWeight: 700 }}>{record.acNo}</td>
                                <td style={tdL}>Tariff:</td>
                                <td style={tdV}>{record.tariff}</td>
                            </tr>
                            <tr>
                                <td style={tdL}>Consumer Name:</td>
                                <td style={{ ...tdV, fontWeight: 700, fontSize: 14 }} colSpan={3}>{record.consumerName}</td>
                            </tr>
                            <tr>
                                <td style={tdL}>Meter No:</td>
                                <td style={{ ...tdV, fontFamily: 'monospace', fontWeight: 700 }}>{record.meterNo}</td>
                                <td style={tdL}>Make:</td>
                                <td style={tdV}>{record.make}</td>
                            </tr>
                        </tbody>
                    </table>

                    {/* Readings */}
                    {is3Phase && record.readings3Phase ? (
                        <>
                            <div style={{ fontWeight: 700, fontSize: 13, border: '1px solid #000', background: '#f0f0f0', padding: '4px 8px', marginBottom: 0 }}>
                                METER READINGS (3-PHASE)
                            </div>
                            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16, fontSize: 13 }}>
                                <thead>
                                    <tr style={{ background: '#e8e8e8' }}>
                                        <th style={th}>Reading Type</th>
                                        <th style={th}>Peak kWh</th>
                                        <th style={th}>Off-Peak kWh</th>
                                        <th style={th}>Total kWh</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td style={td}>Reading on MCO / CP-34C</td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 700 }}>{record.readings3Phase.mcoPeakKwh.toLocaleString()}</td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 700 }}>{record.readings3Phase.mcoOffPeakKwh.toLocaleString()}</td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 700 }}>
                                            {(record.readings3Phase.mcoPeakKwh + record.readings3Phase.mcoOffPeakKwh).toLocaleString()}
                                        </td>
                                    </tr>
                                    <tr>
                                        <td style={td}>Reading on Meter</td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 700 }}>{record.readings3Phase.meterPeakKwh.toLocaleString()}</td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 700 }}>{record.readings3Phase.meterOffPeakKwh.toLocaleString()}</td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 700 }}>
                                            {(record.readings3Phase.meterPeakKwh + record.readings3Phase.meterOffPeakKwh).toLocaleString()}
                                        </td>
                                    </tr>
                                    <tr style={{ background: '#fff8e1' }}>
                                        <td style={{ ...td, fontWeight: 700 }}>Units Recovered</td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 700, color: '#800000' }}>
                                            {record.readings3Phase.recoveredPeak.toLocaleString()}
                                        </td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 700, color: '#800000' }}>
                                            {record.readings3Phase.recoveredOffPeak.toLocaleString()}
                                        </td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 900, fontSize: 15, color: '#00008b', background: '#e8f4fd' }}>
                                            {record.readings3Phase.recoveredTotal.toLocaleString()}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </>
                    ) : record.readings1Phase ? (
                        <>
                            <div style={{ fontWeight: 700, fontSize: 13, border: '1px solid #000', background: '#f0f0f0', padding: '4px 8px', marginBottom: 0 }}>
                                METER READINGS (SINGLE PHASE)
                            </div>
                            <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16, fontSize: 13 }}>
                                <thead>
                                    <tr style={{ background: '#e8e8e8' }}>
                                        <th style={th}>Reading Type</th>
                                        <th style={th}>Reading (kWh)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    <tr>
                                        <td style={td}>Reading on MCO / CP-21C</td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 700 }}>{record.readings1Phase.readingOnMCO.toLocaleString()}</td>
                                    </tr>
                                    <tr>
                                        <td style={td}>Reading on Meter</td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 700 }}>{record.readings1Phase.readingOnMeter.toLocaleString()}</td>
                                    </tr>
                                    <tr style={{ background: '#fff8e1' }}>
                                        <td style={{ ...td, fontWeight: 700 }}>Difference / Units Recovered</td>
                                        <td style={{ ...td, textAlign: 'center', fontWeight: 900, fontSize: 15, color: '#00008b', background: '#e8f4fd' }}>
                                            {record.readings1Phase.difference.toLocaleString()}
                                        </td>
                                    </tr>
                                </tbody>
                            </table>
                        </>
                    ) : null}

                    {/* Fault & Status */}
                    <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16, fontSize: 13 }}>
                        <tbody>
                            <tr>
                                <td style={tdL}>Fault Type:</td>
                                <td style={{ ...tdV, fontWeight: 700 }}>{record.faultType}</td>
                                <td style={tdL}>Status of Meter:</td>
                                <td style={{ ...tdV, fontWeight: 700 }}>{record.meterStatus}</td>
                            </tr>
                            <tr>
                                <td style={tdL}>Technical Remarks:</td>
                                <td colSpan={3} style={{ border: '1px solid #ccc', padding: '6px 10px', minHeight: 50 }}>
                                    {record.technicalRemarks || '—'}
                                </td>
                            </tr>
                        </tbody>
                    </table>

                    {/* TOTAL BOX */}
                    <div style={{
                        border: '2px solid #000', padding: '8px 16px', textAlign: 'right',
                        display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: 24,
                        marginBottom: 24, background: '#f8f8f8'
                    }}>
                        <span style={{ fontSize: 14, fontWeight: 700 }}>TOTAL UNITS RECOVERED:</span>
                        <span style={{ fontSize: 22, fontWeight: 900, color: '#00008b' }}>
                            {is3Phase
                                ? record.readings3Phase?.recoveredTotal.toLocaleString()
                                : record.readings1Phase?.difference.toLocaleString()} kWh
                        </span>
                    </div>

                    {/* Audit Info */}
                    <div style={{ fontSize: 11, color: '#666', marginBottom: 20 }}>
                        Entered by: <strong>{record.createdBy}</strong> &nbsp;|&nbsp;
                        Entry Date: <strong>{new Date(record.createdAt).toLocaleString()}</strong>
                        {record.updatedBy && <> &nbsp;|&nbsp; Updated by: <strong>{record.updatedBy}</strong> on <strong>{record.updatedAt ? new Date(record.updatedAt).toLocaleString() : ''}</strong></>}
                    </div>

                    {/* Signature Area */}
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 30, marginTop: 16 }}>
                        {['Prepared By', 'Checked By', 'Approved By'].map(label => (
                            <div key={label} style={{ textAlign: 'center' }}>
                                <div style={{ borderBottom: '1px solid #000', marginBottom: 6, height: 40 }} />
                                <div style={{ fontSize: 12, fontWeight: 700 }}>{label}</div>
                                <div style={{ fontSize: 11, color: '#666' }}>Name &amp; Stamp</div>
                            </div>
                        ))}
                    </div>

                    {/* Footer */}
                    <div style={{
                        marginTop: 20, paddingTop: 10, borderTop: '2px solid #000',
                        fontSize: 11, textAlign: 'center', color: '#666'
                    }}>
                        Generated by Meter Lab ERP System &nbsp;|&nbsp; Electricity Department &nbsp;|&nbsp; {printDate}
                    </div>
                </div>
            )}

            {/* Print CSS injected inline for accurate print */}
            <style>{`
        @media print {
          .no-print { display: none !important; }
          .sidebar, .topbar, nav { display: none !important; }
          .main-content { margin: 0 !important; }
          .page-body { padding: 0 !important; }
          body { background: #fff !important; }
          #print-area { border: none !important; max-width: 100% !important; }
        }
      `}</style>
        </div>
    );
}

const tdL: React.CSSProperties = {
    border: '1px solid #ccc', padding: '6px 10px', background: '#f5f5f5',
    fontWeight: 700, fontSize: 12, width: '20%', whiteSpace: 'nowrap'
};
const tdV: React.CSSProperties = {
    border: '1px solid #ccc', padding: '6px 10px', width: '30%'
};
const th: React.CSSProperties = {
    border: '1px solid #999', padding: '6px 10px', background: '#ddd',
    fontWeight: 700, textAlign: 'center', fontSize: 12
};
const td: React.CSSProperties = {
    border: '1px solid #ccc', padding: '6px 10px'
};
