'use client';
import { useState, useEffect } from 'react';
import { activityDB, ActivityLog } from '@/lib/db';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

const ACTION_BADGE: Record<string, string> = {
    CREATE: 'badge-green', UPDATE: 'badge-blue', DELETE: 'badge-red',
    LOGIN: 'badge-teal', LOGOUT: 'badge-gray',
};

export default function ActivityLogPage() {
    const { isAdmin } = useAuth();
    const router = useRouter();
    const [logs, setLogs] = useState<ActivityLog[]>([]);
    const [search, setSearch] = useState('');
    const [filterAction, setFilterAction] = useState('');
    const [page, setPage] = useState(1);
    const PER_PAGE = 20;

    useEffect(() => {
        if (!isAdmin) { router.push('/dashboard'); return; }
        setLogs(activityDB.getAll());
    }, [isAdmin, router]);

    const filtered = logs.filter(l => {
        if (search && !l.userName.toLowerCase().includes(search.toLowerCase()) && !l.details.toLowerCase().includes(search.toLowerCase())) return false;
        if (filterAction && l.action !== filterAction) return false;
        return true;
    });

    const paged = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);
    const totalPages = Math.ceil(filtered.length / PER_PAGE);

    const actionStats = ['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'].map(a => ({
        action: a, count: logs.filter(l => l.action === a).length
    }));

    return (
        <div>
            <div className="section-head">
                <div>
                    <h2>📋 Activity Log</h2>
                    <span className="sub">Complete audit trail of all user actions</span>
                </div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)', background: 'var(--bg-hover)', padding: '6px 14px', borderRadius: 8, border: '1px solid var(--border)' }}>
                    {logs.length} total events
                </div>
            </div>

            {/* Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: 12, marginBottom: 20 }}>
                {actionStats.map(s => (
                    <div key={s.action} className="card" style={{ textAlign: 'center', padding: '14px 10px' }}>
                        <div style={{ fontSize: 20, fontWeight: 800, color: 'var(--text-primary)' }}>{s.count}</div>
                        <div><span className={`badge ${ACTION_BADGE[s.action] || 'badge-gray'}`} style={{ fontSize: 10 }}>{s.action}</span></div>
                    </div>
                ))}
            </div>

            {/* Filters */}
            <div className="card" style={{ marginBottom: 16, padding: 14 }}>
                <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
                    <div className="form-group" style={{ flex: 1 }}>
                        <label className="form-label">Search (User / Details)</label>
                        <input className="form-input" placeholder="Search logs..." value={search} onChange={e => setSearch(e.target.value)} />
                    </div>
                    <div className="form-group">
                        <label className="form-label">Action Type</label>
                        <select className="form-select" value={filterAction} onChange={e => setFilterAction(e.target.value)}>
                            <option value="">All Actions</option>
                            {['CREATE', 'UPDATE', 'DELETE', 'LOGIN', 'LOGOUT'].map(a => <option key={a}>{a}</option>)}
                        </select>
                    </div>
                    <button className="btn btn-ghost btn-sm" onClick={() => { setSearch(''); setFilterAction(''); }} style={{ height: 40 }}>Clear</button>
                </div>
            </div>

            {/* Log Table */}
            <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                <div className="table-wrap">
                    <table>
                        <thead>
                            <tr>
                                <th>#</th>
                                <th>Timestamp</th>
                                <th>User</th>
                                <th>Action</th>
                                <th>Details</th>
                                <th>Record ID</th>
                            </tr>
                        </thead>
                        <tbody>
                            {paged.map((log, i) => (
                                <tr key={log.id}>
                                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>{(page - 1) * PER_PAGE + i + 1}</td>
                                    <td style={{ fontSize: 12, whiteSpace: 'nowrap' }}>
                                        {new Date(log.timestamp).toLocaleString('en-PK', {
                                            day: '2-digit', month: 'short', year: 'numeric',
                                            hour: '2-digit', minute: '2-digit'
                                        })}
                                    </td>
                                    <td>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                            <div style={{
                                                width: 26, height: 26, borderRadius: '50%',
                                                background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                                fontSize: 11, color: '#fff', fontWeight: 700, flexShrink: 0
                                            }}>{log.userName?.[0]?.toUpperCase()}</div>
                                            <span style={{ fontWeight: 600, fontSize: 13 }}>{log.userName}</span>
                                        </div>
                                    </td>
                                    <td><span className={`badge ${ACTION_BADGE[log.action] || 'badge-gray'}`}>{log.action}</span></td>
                                    <td style={{ maxWidth: 320, overflow: 'hidden', textOverflow: 'ellipsis', fontSize: 13 }}>{log.details}</td>
                                    <td style={{ fontFamily: 'monospace', fontSize: 11, color: 'var(--text-muted)' }}>
                                        {log.recordId ? log.recordId.slice(0, 12) + '...' : '—'}
                                    </td>
                                </tr>
                            ))}
                            {paged.length === 0 && (
                                <tr><td colSpan={6} style={{ textAlign: 'center', padding: 40, color: 'var(--text-muted)' }}>No activity log entries found</td></tr>
                            )}
                        </tbody>
                    </table>
                </div>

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
        </div>
    );
}
