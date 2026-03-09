'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { SUB_DIVISIONS, FAULT_TYPES, TARIFF_TYPES, METER_MAKES } from '@/lib/db';

export default function SettingsPage() {
    const { user, isAdmin } = useAuth();
    const [theme, setTheme] = useState<'dark' | 'light'>('dark');
    const [saved, setSaved] = useState('');

    useEffect(() => {
        const t = localStorage.getItem('erp_theme') as 'dark' | 'light' || 'dark';
        setTheme(t);
    }, []);

    const applyTheme = (t: 'dark' | 'light') => {
        setTheme(t);
        document.body.className = `theme-${t}`;
        localStorage.setItem('erp_theme', t);
        setSaved('Theme updated!');
        setTimeout(() => setSaved(''), 2000);
    };

    const clearAllData = () => {
        if (!confirm('WARNING: This will delete ALL records and activity logs. Are you absolutely sure?')) return;
        if (!confirm('FINAL WARNING: All data will be permanently deleted. Type OK to confirm.')) return;
        localStorage.removeItem('meter_erp_records');
        localStorage.removeItem('meter_erp_logs');
        setSaved('All data cleared. Refresh to reinitialize.');
    };

    const exportBackup = () => {
        const backup = {
            records: JSON.parse(localStorage.getItem('meter_erp_records') || '[]'),
            users: JSON.parse(localStorage.getItem('meter_erp_users') || '[]'),
            logs: JSON.parse(localStorage.getItem('meter_erp_logs') || '[]'),
            exportDate: new Date().toISOString(),
            version: '1.0',
        };
        const a = document.createElement('a');
        a.href = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
        a.download = `meter_erp_backup_${new Date().toISOString().split('T')[0]}.json`;
        a.click();
        setSaved('Backup downloaded!');
        setTimeout(() => setSaved(''), 2000);
    };

    const THEME_OPTIONS = [
        { key: 'dark', label: 'Dark Mode', icon: '🌙', desc: 'Dark background — less eye strain at night' },
        { key: 'light', label: 'Light Mode', icon: '☀️', desc: 'Light background — better for bright environments' },
    ];

    return (
        <div>
            <div className="section-head">
                <div>
                    <h2>⚙️ Settings</h2>
                    <span className="sub">System preferences, theme, and data management</span>
                </div>
            </div>

            {saved && (
                <div style={{
                    background: 'rgba(34,197,94,0.1)', border: '1px solid rgba(34,197,94,0.3)',
                    color: '#4ade80', padding: '12px 18px', borderRadius: 10, marginBottom: 20,
                    display: 'flex', alignItems: 'center', gap: 10, animation: 'slideUp 0.3s ease'
                }}>
                    ✅ {saved}
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>

                {/* Theme */}
                <div className="card">
                    <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>🎨 Theme / Appearance</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {THEME_OPTIONS.map(opt => (
                            <button key={opt.key}
                                onClick={() => applyTheme(opt.key as any)}
                                style={{
                                    display: 'flex', alignItems: 'center', gap: 14,
                                    padding: '14px 16px', borderRadius: 10, border: `2px solid ${theme === opt.key ? 'var(--accent)' : 'var(--border)'}`,
                                    background: theme === opt.key ? 'var(--accent-soft)' : 'var(--bg-hover)',
                                    cursor: 'pointer', transition: 'all 0.2s', textAlign: 'left'
                                }}
                            >
                                <span style={{ fontSize: 24 }}>{opt.icon}</span>
                                <div>
                                    <div style={{ fontWeight: 700, fontSize: 14, color: theme === opt.key ? 'var(--accent)' : 'var(--text-primary)' }}>{opt.label}</div>
                                    <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 2 }}>{opt.desc}</div>
                                </div>
                                {theme === opt.key && <span style={{ marginLeft: 'auto', color: 'var(--accent)', fontSize: 18 }}>✓</span>}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Account Info */}
                <div className="card">
                    <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>👤 Account Information</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {[
                            { label: 'Full Name', value: user?.name },
                            { label: 'Username', value: `@${user?.username}` },
                            { label: 'Role', value: user?.role === 'admin' ? '🛡️ Administrator' : '👤 Operator' },
                            { label: 'Account Status', value: '🟢 Active' },
                        ].map(item => (
                            <div key={item.label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 14px', background: 'var(--bg-hover)', borderRadius: 8 }}>
                                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>{item.label}</span>
                                <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>{item.value}</span>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Master Data */}
                <div className="card">
                    <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>🗂️ Master Data Reference</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                        {[
                            { label: 'Sub Divisions', items: SUB_DIVISIONS, color: '#6366f1' },
                            { label: 'Fault Types', items: FAULT_TYPES, color: '#ef4444' },
                            { label: 'Tariff Types', items: TARIFF_TYPES, color: '#22c55e' },
                            { label: 'Meter Makes', items: METER_MAKES, color: '#f59e0b' },
                        ].map(cat => (
                            <div key={cat.label}>
                                <div style={{ fontSize: 12, fontWeight: 700, color: cat.color, marginBottom: 6 }}>{cat.label} ({cat.items.length})</div>
                                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                    {cat.items.map(item => (
                                        <span key={item} style={{ fontSize: 11, padding: '3px 8px', borderRadius: 20, background: `${cat.color}20`, color: cat.color, fontWeight: 600 }}>
                                            {item}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        ))}
                    </div>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 12 }}>
                        💡 In the production version, these lists will be editable by Admin through the Master Data module.
                    </p>
                </div>

                {/* Data Management (Admin only) */}
                {isAdmin && (
                    <div className="card">
                        <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>🗄️ Data Management</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
                            <div style={{ background: 'var(--bg-hover)', borderRadius: 10, padding: 14, border: '1px solid var(--border)' }}>
                                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>📦 Export Backup</div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>Download all records, users, and logs as a JSON backup file.</div>
                                <button className="btn btn-success btn-sm" onClick={exportBackup}>📥 Download Backup</button>
                            </div>
                            <div style={{ background: 'rgba(239,68,68,0.05)', borderRadius: 10, padding: 14, border: '1px solid rgba(239,68,68,0.2)' }}>
                                <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--danger)', marginBottom: 4 }}>⚠️ Clear All Data</div>
                                <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10 }}>
                                    Permanently delete all meter records and activity logs. Users will be preserved.
                                </div>
                                <button className="btn btn-danger btn-sm" onClick={clearAllData}>🗑️ Clear All Data</button>
                            </div>
                        </div>
                    </div>
                )}

                {/* System Info */}
                <div className="card" style={{ gridColumn: isAdmin ? 'auto' : '1/-1' }}>
                    <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>ℹ️ System Information</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                        {[
                            ['System Name', 'Meter Lab ERP'],
                            ['Version', '1.0.0'],
                            ['Department', 'Electricity Department'],
                            ['Module', 'Meter & Testing Lab'],
                            ['Data Storage', 'Local Browser Storage'],
                            ['Theme', theme === 'dark' ? 'Dark Mode' : 'Light Mode'],
                            ['Tech Stack', 'Next.js + TypeScript'],
                            ['Last Updated', new Date().toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })],
                        ].map(([k, v]) => (
                            <div key={k} style={{ background: 'var(--bg-hover)', padding: '10px 14px', borderRadius: 8 }}>
                                <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2 }}>{k}</div>
                                <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>{v}</div>
                            </div>
                        ))}
                    </div>

                    <div style={{ marginTop: 16, padding: 14, borderRadius: 10, background: 'var(--accent-soft)', border: '1px solid var(--accent)33' }}>
                        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent)', marginBottom: 8 }}>🚀 Future Modules Planned</div>
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {['Theft Detection Cases', 'Meter Accuracy Testing', 'Slow Meter Verification',
                                'Burnt Meter Reports', 'EPROM Data Retrieval Logs', 'Consumer Complaint Management',
                                'PostgreSQL Cloud DB', '2FA Authentication', 'Approval Workflow'
                            ].map(m => (
                                <span key={m} style={{ fontSize: 11, padding: '4px 10px', borderRadius: 20, background: 'var(--bg-hover)', color: 'var(--text-muted)', border: '1px solid var(--border)' }}>
                                    {m}
                                </span>
                            ))}
                        </div>
                    </div>
                </div>

            </div>
        </div>
    );
}
