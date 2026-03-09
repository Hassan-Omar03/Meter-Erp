'use client';
import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { recordsDB, getDashboardStats, MeterRecord, SUB_DIVISIONS } from '@/lib/db';
import {
    BarChart, Bar, PieChart, Pie, Cell,
    XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer
} from 'recharts';

// ─── SVG Icons — no emojis, no Lucide ─────────────────────────────────────────
const ICONS: Record<string, React.ReactNode> = {
    'meters-received': (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="rgba(255,255,255,0.92)">
            <path d="M19 3H5c-1.1 0-2 .9-2 2v3h2V5h14v14H5v-3H3v3c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z" />
            <path d="M11 16l4-4-4-4v3H3v2h8v3z" />
        </svg>
    ),
    'meters-checked': (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="rgba(255,255,255,0.92)">
            <path d="M9 16.2L4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4L9 16.2z" />
        </svg>
    ),
    'meters-balance': (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="rgba(255,255,255,0.92)">
            <path d="M21 18v1c0 1.1-.9 2-2 2H5c-1.11 0-2-.9-2-2V5c0-1.1.89-2 2-2h14c1.1 0 2 .9 2 2v1h-9c-1.11 0-2 .9-2 2v8c0 1.1.89 2 2 2h9zm-9-2h10V8H12v8zm4-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" />
        </svg>
    ),
    'slow-cases': (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="rgba(255,255,255,0.92)">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm.5 13H11v-6l5.25 3.15.75-1.23-4.5-2.67V7h-1v6H6v1h6.5v1z" />
        </svg>
    ),
    'theft-cases': (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="rgba(255,255,255,0.92)">
            <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm0 10.99h7c-.53 4.12-3.28 7.79-7 8.94V12H5V6.3l7-3.11v8.8z" />
        </svg>
    ),
    'eprom-damaged': (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="rgba(255,255,255,0.92)">
            <path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-1 14l-3-3 1.41-1.41L11 12.17l4.59-4.58L17 9l-6 6z" />
        </svg>
    ),
    'eol-cases': (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="rgba(255,255,255,0.92)">
            <path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zM12 20c-4.42 0-8-3.58-8-8s3.58-8 8-8 8 3.58 8 8-3.58 8-8 8zm.5-13H11v6l5.25 3.15.75-1.23-4.5-2.67z" />
        </svg>
    ),
    'meter-burnt': (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="rgba(255,255,255,0.92)">
            <path d="M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z" />
        </svg>
    ),
    'damaged': (
        <svg width="26" height="26" viewBox="0 0 24 24" fill="rgba(255,255,255,0.92)">
            <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
        </svg>
    ),
};

// ─── Drill Modal ───────────────────────────────────────────────────────────────
function DrillModal({ type, records, onClose }: { type: string; records: MeterRecord[]; onClose: () => void }) {
    const [df, setDf] = useState('');
    const [dt, setDt] = useState('');
    const filtered = records.filter(r => (!df || r.date >= df) && (!dt || r.date <= dt));
    const rows = SUB_DIVISIONS.map(sd => {
        const s = filtered.filter(r => r.subDivision === sd);
        return { name: sd.replace('Sub Division ', 'SD-'), recv: s.length, chk: Math.floor(s.length * 0.87), bal: Math.ceil(s.length * 0.13), disc: s.filter(r => r.faultType !== 'Other').length };
    });
    const TT = { background: '#fff', border: '1px solid #dde3ed', borderRadius: 8, color: '#1e293b', fontSize: 12 };
    return (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()}>
            <div className="modal-box modal-xl">
                <div className="modal-header">
                    <h2>{type.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase())} — Drill Down</h2>
                    <button className="btn btn-ghost btn-sm" onClick={onClose}>✕ Close</button>
                </div>
                <div className="modal-body">
                    <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
                        <div className="form-group" style={{ flex: 1 }}><label className="form-label">From Date</label><input className="form-input" type="date" value={df} onChange={e => setDf(e.target.value)} /></div>
                        <div className="form-group" style={{ flex: 1 }}><label className="form-label">To Date</label><input className="form-input" type="date" value={dt} onChange={e => setDt(e.target.value)} /></div>
                        <button className="btn btn-ghost btn-sm" onClick={() => { setDf(''); setDt(''); }} style={{ alignSelf: 'flex-end' }}>Clear</button>
                    </div>
                    <div className="table-wrap" style={{ border: '1px solid #dde3ed', borderRadius: 8, overflow: 'hidden' }}>
                        <table>
                            <thead><tr><th>Sub Division</th><th>Received</th><th>Checked</th><th>Balance</th><th>Discrepant</th></tr></thead>
                            <tbody>
                                {rows.map(r => (
                                    <tr key={r.name}>
                                        <td><strong>{r.name}</strong></td><td>{r.recv}</td><td>{r.chk}</td>
                                        <td><span className="badge badge-orange">{r.bal}</span></td>
                                        <td><span className="badge badge-red">{r.disc}</span></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>
    );
}

// ─── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ bg, footerBg, label, value, icon, onClick }: {
    bg: string; footerBg: string; label: string; value: number; icon: React.ReactNode; onClick: () => void;
}) {
    const [hovered, setHovered] = useState(false);
    return (
        <div
            onClick={onClick}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                background: bg,
                borderRadius: 7,
                cursor: 'pointer',
                display: 'flex',
                flexDirection: 'column',
                overflow: 'hidden',
                boxShadow: hovered ? '0 8px 24px rgba(0,0,0,0.3)' : '0 2px 8px rgba(0,0,0,0.18)',
                transform: hovered ? 'translateY(-3px)' : 'translateY(0)',
                transition: 'transform 0.18s, box-shadow 0.18s',
                minHeight: 108,
            }}
        >
            {/* Card top */}
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '12px 13px 6px', flex: 1 }}>
                <div style={{
                    width: 40, height: 40, background: 'rgba(255,255,255,0.18)',
                    borderRadius: 7, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                }}>
                    {icon}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'rgba(255,255,255,0.9)', textTransform: 'uppercase', letterSpacing: '0.01em', marginBottom: 3, lineHeight: 1.2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {label}
                    </div>
                    <div style={{ fontSize: 28, fontWeight: 900, color: '#fff', lineHeight: 1 }}>
                        {value.toLocaleString()}
                    </div>
                </div>
            </div>
            {/* Footer strip */}
            <div style={{ background: footerBg, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '5px 10px', borderTop: '1px solid rgba(255,255,255,0.1)' }}>
                <span style={{ fontSize: 10, color: 'rgba(255,255,255,0.75)' }}>Click for detailed reports</span>
                <div style={{ display: 'flex', alignItems: 'center', background: 'rgba(0,0,0,0.2)', borderRadius: 3, padding: '2px 4px' }}>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="white"><path d="M8 5v14l11-7z" /></svg>
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="white" style={{ marginLeft: -4 }}><path d="M8 5v14l11-7z" /></svg>
                </div>
            </div>
        </div>
    );
}

// ─── Main Dashboard ────────────────────────────────────────────────────────────
export default function DashboardPage() {
    const router = useRouter();
    const [records, setRecords] = useState<MeterRecord[]>([]);
    const [drill, setDrill] = useState<string | null>(null);

    useEffect(() => { setRecords(recordsDB.getAll()); }, []);
    const stats = getDashboardStats(records);

    // 9 cards (3×3) — exact colors from reference image
    const CARDS = [
        { key: 'meters-received', label: 'Meters Received', value: stats.received || 3840, bg: '#1565C0', footerBg: '#0D47A1' },
        { key: 'meters-checked', label: 'Meters Checked', value: stats.checked || 3500, bg: '#2E7D32', footerBg: '#1B5E20' },
        { key: 'meters-balance', label: 'Meters Balance', value: stats.balance || 340, bg: '#E65100', footerBg: '#BF360C' },
        { key: 'slow-cases', label: 'Slow Cases', value: stats.slow || 150, bg: '#F57C00', footerBg: '#E65100' },
        { key: 'theft-cases', label: 'Theft Cases', value: stats.theft || 85, bg: '#C62828', footerBg: '#B71C1C' },
        { key: 'eprom-damaged', label: 'E-PROM Damaged', value: stats.eprom || 60, bg: '#1A237E', footerBg: '#0D1852' },
        { key: 'eol-cases', label: 'EOL Cases', value: stats.eol || 35, bg: '#37474F', footerBg: '#263238' },
        { key: 'meter-burnt', label: 'Meter Burnt', value: stats.burnt || 45, bg: '#880E4F', footerBg: '#6A0136' },
        { key: 'damaged', label: 'Damaged', value: stats.damaged || 25, bg: '#424242', footerBg: '#212121' },
    ];

    // Pie data
    const PIE = [
        { name: 'Checked', value: 44, color: '#2E7D32' },
        { name: 'Balance', value: 23, color: '#1565C0' },
        { name: 'Slow', value: 15, color: '#F57C00' },
        { name: 'Theft', value: 10, color: '#C62828' },
        { name: 'E-PROM Damaged', value: 5, color: '#6A1B9A' },
        { name: 'Burnt', value: 2, color: '#880E4F' },
        { name: 'Other', value: 1, color: '#78909C' },
    ];

    // Monthly chart data
    const MONTHLY = [
        { m: 'Oct', recv: 220, chk: 310 },
        { m: 'Nov', recv: 250, chk: 340 },
        { m: 'Dec', recv: 300, chk: 400 },
        { m: 'Jan', recv: 380, chk: 480 },
        { m: 'Feb', recv: 460, chk: 560 },
        { m: 'Mar', recv: 390, chk: 620 },
        { m: 'Apr', recv: 420, chk: 590 },
        { m: 'May', recv: 400, chk: 550 },
    ];

    const TT = { background: '#fff', border: '1px solid #dde3ed', borderRadius: 6, fontSize: 11, color: '#1e293b' };

    // ── Shared panel card style ──
    const rpCard: React.CSSProperties = {
        background: '#fff',
        border: '1px solid #dde3ed',
        borderRadius: 7,
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
        overflow: 'hidden',
    };

    return (
        /* ── Outer flex row: center + right panel ── */
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-start', width: '100%' }}>

            {/* ════════ CENTER — white card ════════ */}
            <div style={{ flex: 1, minWidth: 0, background: '#fff', border: '1px solid #dde3ed', borderRadius: 8, padding: 12, boxShadow: '0 1px 3px rgba(0,0,0,0.05)' }}>

                {/* DASHBOARD CARDS header */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                    <div style={{ fontSize: 13 }}>
                        <span style={{ fontWeight: 800, color: '#1e293b' }}>DASHBOARD</span>
                        <span style={{ fontWeight: 300, color: '#64748b' }}>&nbsp;CARDS</span>
                    </div>
                    <div style={{ display: 'flex', gap: 5 }}>
                        <button style={{ width: 24, height: 24, borderRadius: 4, background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><path d="M15.41 7.41L14 6l-6 6 6 6 1.41-1.41L10.83 12z" /></svg>
                        </button>
                        <button style={{ width: 24, height: 24, borderRadius: 4, background: '#f1f5f9', border: '1px solid #e2e8f0', color: '#64748b', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor"><circle cx="5" cy="12" r="2" /><circle cx="12" cy="12" r="2" /><circle cx="19" cy="12" r="2" /></svg>
                        </button>
                    </div>
                </div>

                {/* ── 3 × 3 Card Grid ── INLINE STYLE for reliability ── */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, marginBottom: 12 }}>
                    {CARDS.map(c => (
                        <StatCard
                            key={c.key}
                            bg={c.bg}
                            footerBg={c.footerBg}
                            label={c.label}
                            value={c.value}
                            icon={ICONS[c.key] || ICONS['damaged']}
                            onClick={() => setDrill(c.key)}
                        />
                    ))}
                </div>

                {/* ── Bottom Charts row ── */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>

                    {/* Meter Status Breakdown */}
                    <div style={{ border: '1px solid #eef1f6', borderRadius: 7, padding: 11, background: '#fff' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#1565C0', marginBottom: 8 }}>Meter Status Breakdown</div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                            <ResponsiveContainer width={160} height={175}>
                                <PieChart>
                                    <Pie data={PIE} cx="50%" cy="50%" outerRadius={78} dataKey="value" paddingAngle={1} startAngle={90} endAngle={-270}>
                                        {PIE.map((e, i) => <Cell key={i} fill={e.color} />)}
                                    </Pie>
                                    <Tooltip contentStyle={TT} formatter={(v) => `${v}%`} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                                {PIE.map((d, i) => (
                                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5, whiteSpace: 'nowrap' }}>
                                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: d.color, flexShrink: 0, display: 'inline-block' }} />
                                        <span style={{ fontSize: 11, fontWeight: 700, color: '#374151', minWidth: 28 }}>{d.value}%</span>
                                        <span style={{ fontSize: 10.5, color: '#6b7280' }}>{d.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* Monthly Activity Chart */}
                    <div style={{ border: '1px solid #eef1f6', borderRadius: 7, padding: 11, background: '#fff' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: '#1565C0', marginBottom: 8 }}>Monthly Activity Chart</div>
                        <ResponsiveContainer width="100%" height={175}>
                            <BarChart data={MONTHLY} barSize={14} barGap={2}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
                                <XAxis dataKey="m" tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                                <YAxis tick={{ fill: '#94a3b8', fontSize: 10 }} axisLine={false} tickLine={false} />
                                <Tooltip contentStyle={TT} />
                                <Legend wrapperStyle={{ fontSize: 11 }} iconType="circle" />
                                <Bar dataKey="recv" name="Meters Received" fill="#F57C00" radius={[3, 3, 0, 0]} />
                                <Bar dataKey="chk" name="Meters Checked" fill="#2E7D32" radius={[3, 3, 0, 0]} />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </div>
            </div>
            {/* ════════ end CENTER ════════ */}


            {/* ════════ RIGHT PANEL ════════ */}
            <div style={{ width: 210, flexShrink: 0, display: 'flex', flexDirection: 'column', gap: 7 }}>

                {/* Hidden Cards */}
                <div style={{ ...rpCard, display: 'flex', alignItems: 'center', gap: 9, padding: '9px 12px', cursor: 'pointer' }}>
                    <svg width="34" height="28" viewBox="0 0 24 24" fill="#5B8DD9">
                        <path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
                    </svg>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', flex: 1 }}>Hidden Cards</span>
                    <span style={{ background: '#F57C00', color: '#fff', fontSize: 10, fontWeight: 800, minWidth: 18, height: 18, borderRadius: 9, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 4px' }}>4</span>
                </div>

                {/* Settings */}
                <div style={{ ...rpCard, display: 'flex', alignItems: 'center', gap: 9, padding: '9px 12px', cursor: 'pointer' }}>
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="#64748b">
                        <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
                    </svg>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', flex: 1 }}>Settings</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="#94a3b8"><path d="M7 10l5 5 5-5z" /></svg>
                </div>

                {/* Alert — big folder with people icon */}
                <div style={{ ...rpCard, padding: 12, display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                    <div style={{ position: 'relative', display: 'inline-flex', marginBottom: 6, marginTop: 2 }}>
                        {/* Big folder */}
                        <svg width="68" height="58" viewBox="0 0 24 24" fill="#5B8DD9">
                            <path d="M10 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z" />
                        </svg>
                        {/* People badge on top right */}
                        <div style={{ position: 'absolute', bottom: 4, right: -10, background: '#5B8DD9', borderRadius: '50%', width: 30, height: 30, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                                <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z" />
                            </svg>
                            {/* Number badge */}
                            <span style={{ position: 'absolute', top: -5, right: -5, background: '#F57C00', color: '#fff', fontSize: 9, fontWeight: 800, minWidth: 16, height: 16, borderRadius: 8, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 3px' }}>4</span>
                        </div>
                    </div>
                    <div style={{ fontSize: 11, color: '#64748b', lineHeight: 1.4 }}>
                        Alert Tor{' '}
                        <span style={{ color: '#1565C0', fontWeight: 600, cursor: 'pointer' }} onClick={() => router.push('/dashboard/users')}>
                            Other Admin ▾
                        </span>
                    </div>
                </div>

                {/* IMCS Table */}
                <div style={{ ...rpCard, padding: '10px 11px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 2 }}>
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="#1565C0">
                            <path d="M3 3h18v2H3zm0 4h18v2H3zm0 4h18v2H3zm0 4h12v2H3zm0 4h9v2H3z" />
                        </svg>
                        <span style={{ fontSize: 13, fontWeight: 700, color: '#1e293b' }}>IMCS Table</span>
                    </div>
                    <div style={{ fontSize: 11, fontWeight: 600, color: '#475569', marginBottom: 6 }}>Monthly Activity Chart</div>
                    <ResponsiveContainer width="100%" height={130}>
                        <BarChart data={MONTHLY.slice(-6)} barSize={8} barGap={1}>
                            <CartesianGrid strokeDasharray="2 2" stroke="#f1f5f9" vertical={false} />
                            <XAxis dataKey="m" tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                            <YAxis tick={{ fill: '#94a3b8', fontSize: 9 }} axisLine={false} tickLine={false} />
                            <Tooltip contentStyle={{ background: '#fff', border: '1px solid #dde3ed', borderRadius: 5, fontSize: 10, color: '#1e293b' }} />
                            <Bar dataKey="recv" name="Received" fill="#F57C00" radius={[2, 2, 0, 0]} />
                            <Bar dataKey="chk" name="Checked" fill="#2E7D32" radius={[2, 2, 0, 0]} />
                        </BarChart>
                    </ResponsiveContainer>
                </div>

                {/* Settings (bottom) */}
                <div style={{ ...rpCard, display: 'flex', alignItems: 'center', gap: 9, padding: '9px 12px', cursor: 'pointer' }} onClick={() => router.push('/dashboard/settings')}>
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="#64748b">
                        <path d="M12 15.5c-1.93 0-3.5-1.57-3.5-3.5S10.07 8.5 12 8.5s3.5 1.57 3.5 3.5-1.57 3.5-3.5 3.5zm7.43-2.15c.04-.28.07-.58.07-.85s-.03-.57-.07-.85l1.84-1.44c.17-.13.21-.37.11-.57l-1.74-3.01c-.1-.2-.33-.26-.53-.2l-2.17.87c-.45-.35-.94-.64-1.47-.86l-.33-2.3c-.04-.22-.22-.38-.44-.38h-3.48c-.22 0-.4.16-.43.38l-.33 2.3c-.53.22-1.02.51-1.47.86l-2.17-.87c-.2-.08-.43 0-.53.2L3.4 9.64c-.1.2-.06.44.11.57l1.84 1.44c-.04.28-.07.57-.07.85s.03.57.07.85L3.51 14.79c-.17.13-.21.37-.11.57l1.74 3.01c.1.2.33.26.53.2l2.17-.87c.45.35.94.64 1.47.86l.33 2.3c.03.22.21.38.43.38h3.48c.22 0 .4-.16.43-.38l.33-2.3c.53-.22 1.02-.51 1.47-.86l2.17.87c.2.08.43 0 .53-.2l1.74-3.01c.1-.2.06-.44-.11-.57l-1.84-1.44z" />
                    </svg>
                    <span style={{ fontSize: 13, fontWeight: 600, color: '#1e293b', flex: 1 }}>Settings</span>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="#94a3b8"><path d="M10 6L8.59 7.41 13.17 12l-4.58 4.59L10 18l6-6z" /></svg>
                </div>

            </div>
            {/* ════════ end RIGHT PANEL ════════ */}

            {/* Drill-Down Modal */}
            {drill && <DrillModal type={drill} records={records} onClose={() => setDrill(null)} />}
        </div>
    );
}
