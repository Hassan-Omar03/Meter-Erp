'use client';
import { useState, useEffect } from 'react';
import { useAuth } from '@/context/AuthContext';
import { usersDB, User } from '@/lib/db';
import { useRouter } from 'next/navigation';

export default function UsersPage() {
    const { isAdmin, user: currentUser } = useAuth();
    const router = useRouter();
    const [users, setUsers] = useState<User[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [editUser, setEditUser] = useState<User | null>(null);
    const [delUser, setDelUser] = useState<User | null>(null);
    const [form, setForm] = useState({ name: '', username: '', password: '', role: 'operator' as 'admin' | 'operator', active: true });
    const [error, setError] = useState('');

    useEffect(() => {
        if (!isAdmin) { router.push('/dashboard'); return; }
        setUsers(usersDB.getAll());
    }, [isAdmin, router]);

    const openAdd = () => {
        setEditUser(null);
        setForm({ name: '', username: '', password: '', role: 'operator', active: true });
        setError('');
        setShowModal(true);
    };

    const openEdit = (u: User) => {
        setEditUser(u);
        setForm({ name: u.name, username: u.username, password: '', role: u.role, active: u.active });
        setError('');
        setShowModal(true);
    };

    const handleSave = () => {
        if (!form.name || !form.username) { setError('Name and username are required'); return; }
        if (!editUser && !form.password) { setError('Password is required for new user'); return; }
        if (editUser) {
            usersDB.update(editUser.id, {
                name: form.name, username: form.username, role: form.role, active: form.active,
                ...(form.password ? { password: form.password } : {})
            });
        } else {
            usersDB.create({ name: form.name, username: form.username, password: form.password, role: form.role, active: form.active });
        }
        setUsers(usersDB.getAll());
        setShowModal(false);
    };

    const handleDelete = () => {
        if (!delUser) return;
        if (delUser.id === currentUser?.id) { alert("You can't delete your own account."); return; }
        usersDB.delete(delUser.id);
        setUsers(usersDB.getAll());
        setDelUser(null);
    };

    const toggleActive = (u: User) => {
        usersDB.update(u.id, { active: !u.active });
        setUsers(usersDB.getAll());
    };

    return (
        <div>
            <div className="section-head">
                <div>
                    <h2>👥 User Management</h2>
                    <span className="sub">Manage system users and their permissions</span>
                </div>
                <button className="btn btn-primary" onClick={openAdd}>➕ Add User</button>
            </div>

            {/* User Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px,1fr))', gap: 16, marginBottom: 20 }}>
                {users.map(u => (
                    <div key={u.id} className="card" style={{
                        border: `1px solid ${u.active ? 'var(--border)' : 'var(--danger)'}`,
                        opacity: u.active ? 1 : 0.7
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 16 }}>
                            <div style={{
                                width: 52, height: 52, borderRadius: '50%',
                                background: u.role === 'admin'
                                    ? 'linear-gradient(135deg,#6366f1,#8b5cf6)'
                                    : 'linear-gradient(135deg,#0f766e,#14b8a6)',
                                display: 'flex', alignItems: 'center', justifyContent: 'center',
                                fontSize: 20, color: '#fff', fontWeight: 700, flexShrink: 0
                            }}>
                                {u.name[0]?.toUpperCase()}
                            </div>
                            <div>
                                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)' }}>{u.name}</div>
                                <div style={{ fontSize: 13, color: 'var(--text-muted)', fontFamily: 'monospace' }}>@{u.username}</div>
                            </div>
                            <div style={{ marginLeft: 'auto' }}>
                                <span className={`badge ${u.role === 'admin' ? 'badge-purple' : 'badge-teal'}`}>
                                    {u.role === 'admin' ? '🛡️ Admin' : '👤 Operator'}
                                </span>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 14, fontSize: 12 }}>
                            <div style={{ background: 'var(--bg-hover)', padding: '6px 10px', borderRadius: 8 }}>
                                <div style={{ color: 'var(--text-muted)' }}>Status</div>
                                <div style={{ fontWeight: 700, color: u.active ? 'var(--success)' : 'var(--danger)' }}>
                                    {u.active ? '🟢 Active' : '🔴 Inactive'}
                                </div>
                            </div>
                            <div style={{ background: 'var(--bg-hover)', padding: '6px 10px', borderRadius: 8 }}>
                                <div style={{ color: 'var(--text-muted)' }}>Created</div>
                                <div style={{ fontWeight: 600 }}>{new Date(u.createdAt).toLocaleDateString('en-PK', { day: '2-digit', month: 'short', year: 'numeric' })}</div>
                            </div>
                        </div>

                        {/* Permissions */}
                        <div style={{ marginBottom: 14 }}>
                            <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 6, textTransform: 'uppercase' }}>Permissions</div>
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                                {(u.role === 'admin'
                                    ? ['Full Access', 'Edit & Delete', 'View Logs', 'Manage Users', 'Import/Export']
                                    : ['Data Entry', 'Limited Edit', 'View Records']
                                ).map(p => (
                                    <span key={p} style={{
                                        fontSize: 10, padding: '3px 8px', borderRadius: 20,
                                        background: 'var(--accent-soft)', color: 'var(--accent)', fontWeight: 600
                                    }}>{p}</span>
                                ))}
                            </div>
                        </div>

                        <div style={{ display: 'flex', gap: 8 }}>
                            <button className="btn btn-ghost btn-sm" style={{ flex: 1 }} onClick={() => openEdit(u)}>✏️ Edit</button>
                            <button
                                className="btn btn-sm"
                                style={{ flex: 1, background: u.active ? 'rgba(239,68,68,0.1)' : 'rgba(34,197,94,0.1)', color: u.active ? 'var(--danger)' : 'var(--success)', border: `1px solid ${u.active ? 'rgba(239,68,68,0.3)' : 'rgba(34,197,94,0.3)'}` }}
                                onClick={() => toggleActive(u)}
                                disabled={u.id === currentUser?.id}
                            >{u.active ? '🚫 Deactivate' : '✅ Activate'}</button>
                            {isAdmin && u.id !== currentUser?.id && (
                                <button className="btn btn-danger btn-sm btn-icon" onClick={() => setDelUser(u)}>🗑️</button>
                            )}
                        </div>
                    </div>
                ))}
            </div>

            {/* Permissions Reference */}
            <div className="card">
                <h3 style={{ fontSize: 15, fontWeight: 700, marginBottom: 16, color: 'var(--text-primary)' }}>📋 Role Permissions Reference</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
                    {[
                        {
                            role: 'Administrator', icon: '🛡️', color: '#6366f1', permissions: [
                                'Full system access', 'Create, edit, delete records', 'View all dashboard analytics',
                                'Manage users and roles', 'Import/Export data', 'View activity logs', 'System settings'
                            ]
                        },
                        {
                            role: 'Operator', icon: '👤', color: '#14b8a6', permissions: [
                                'Create new meter records', 'Edit own entries', 'View records list',
                                'Generate basic reports', 'Print performa', 'No delete access', 'No user management'
                            ]
                        },
                    ].map(r => (
                        <div key={r.role} style={{ background: 'var(--bg-hover)', borderRadius: 10, padding: 16, border: `1px solid ${r.color}33` }}>
                            <div style={{ fontSize: 14, fontWeight: 700, color: r.color, marginBottom: 12 }}>{r.icon} {r.role}</div>
                            <ul style={{ listStyle: 'none', display: 'flex', flexDirection: 'column', gap: 6 }}>
                                {r.permissions.map(p => (
                                    <li key={p} style={{ fontSize: 13, color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: 8 }}>
                                        <span style={{ color: r.color, fontSize: 10 }}>●</span>{p}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    ))}
                </div>
            </div>

            {/* Add/Edit Modal */}
            {showModal && (
                <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
                    <div className="modal-box">
                        <div className="modal-header">
                            <h2>{editUser ? '✏️ Edit User' : '➕ Add New User'}</h2>
                            <button className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}>✕</button>
                        </div>
                        <div className="modal-body">
                            {error && (
                                <div style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', color: '#f87171', padding: '10px 14px', borderRadius: 8, marginBottom: 16, fontSize: 13 }}>
                                    {error}
                                </div>
                            )}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                                <div className="form-group">
                                    <label className="form-label">Full Name</label>
                                    <input className="form-input" value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} placeholder="Enter full name" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Username</label>
                                    <input className="form-input" value={form.username} onChange={e => setForm(f => ({ ...f, username: e.target.value.toLowerCase().replace(/\s/g, '') }))} placeholder="Enter username" />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">{editUser ? 'New Password (leave blank to keep)' : 'Password'}</label>
                                    <input className="form-input" type="password" value={form.password} onChange={e => setForm(f => ({ ...f, password: e.target.value }))} placeholder={editUser ? 'Leave blank to keep current' : 'Enter password'} />
                                </div>
                                <div className="form-group">
                                    <label className="form-label">Role</label>
                                    <select className="form-select" value={form.role} onChange={e => setForm(f => ({ ...f, role: e.target.value as any }))}>
                                        <option value="operator">👤 Operator</option>
                                        <option value="admin">🛡️ Administrator</option>
                                    </select>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <input type="checkbox" id="active-chk" checked={form.active} onChange={e => setForm(f => ({ ...f, active: e.target.checked }))} style={{ width: 16, height: 16 }} />
                                    <label htmlFor="active-chk" className="form-label" style={{ margin: 0 }}>Account Active</label>
                                </div>
                            </div>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                            <button className="btn btn-primary" onClick={handleSave}>{editUser ? '💾 Update User' : '➕ Create User'}</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Confirm */}
            {delUser && (
                <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setDelUser(null)}>
                    <div className="modal-box" style={{ maxWidth: 420 }}>
                        <div className="modal-header">
                            <h2 style={{ color: 'var(--danger)' }}>⚠️ Delete User</h2>
                            <button className="btn btn-ghost btn-sm" onClick={() => setDelUser(null)}>✕</button>
                        </div>
                        <div className="modal-body">
                            <p style={{ color: 'var(--text-secondary)' }}>Delete <strong>{delUser.name}</strong> (@{delUser.username})? This cannot be undone.</p>
                        </div>
                        <div className="modal-footer">
                            <button className="btn btn-ghost" onClick={() => setDelUser(null)}>Cancel</button>
                            <button className="btn btn-danger" onClick={handleDelete}>🗑️ Delete</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
