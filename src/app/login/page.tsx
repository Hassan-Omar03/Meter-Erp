'use client';
import { useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
    const { login } = useAuth();
    const router = useRouter();
    const [username, setUsername] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const [showPass, setShowPass] = useState(false);

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        setTimeout(() => {
            const ok = login(username, password);
            if (ok) {
                router.push('/dashboard');
            } else {
                setError('Invalid username or password.');
                setLoading(false);
            }
        }, 600);
    };

    return (
        <div className="login-page">
            <div className="login-card">
                {/* Logo */}
                <div style={{ textAlign: 'center', marginBottom: 32 }}>
                    <div style={{
                        width: 64, height: 64, borderRadius: 18,
                        background: 'linear-gradient(135deg,#6366f1,#8b5cf6)',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 28, color: '#fff', margin: '0 auto 16px',
                        boxShadow: '0 8px 24px rgba(99,102,241,0.4)'
                    }}>⚡</div>
                    <h1 style={{ fontSize: 24, fontWeight: 800, color: 'var(--text-primary)' }}>Meter Lab ERP</h1>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 4 }}>Electricity Department — Testing Lab</p>
                </div>

                <form onSubmit={handleSubmit}>
                    <div className="form-group" style={{ marginBottom: 16 }}>
                        <label className="form-label">Username</label>
                        <input
                            className="form-input"
                            type="text"
                            placeholder="Enter username"
                            value={username}
                            onChange={e => setUsername(e.target.value)}
                            autoFocus
                            required
                        />
                    </div>
                    <div className="form-group" style={{ marginBottom: 8, position: 'relative' }}>
                        <label className="form-label">Password</label>
                        <input
                            className="form-input"
                            type={showPass ? 'text' : 'password'}
                            placeholder="Enter password"
                            value={password}
                            onChange={e => setPassword(e.target.value)}
                            required
                            style={{ paddingRight: 44 }}
                        />
                        <button
                            type="button"
                            onClick={() => setShowPass(s => !s)}
                            style={{
                                position: 'absolute', right: 12, bottom: 10,
                                background: 'none', border: 'none', cursor: 'pointer',
                                color: 'var(--text-muted)', fontSize: 16
                            }}
                        >{showPass ? '🙈' : '👁️'}</button>
                    </div>

                    {error && (
                        <div style={{
                            background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)',
                            color: '#f87171', padding: '10px 14px', borderRadius: 8,
                            fontSize: 13, marginBottom: 16
                        }}>{error}</div>
                    )}

                    <button
                        type="submit"
                        className="btn btn-primary w-full"
                        style={{ justifyContent: 'center', marginTop: 8 }}
                        disabled={loading}
                    >
                        {loading ? (
                            <span style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                                <span style={{ animation: 'pulse 1s infinite' }}>⏳</span> Signing in...
                            </span>
                        ) : '🔐 Sign In'}
                    </button>
                </form>

                {/* Demo credentials */}
                <div style={{
                    marginTop: 24, padding: 14, borderRadius: 10,
                    background: 'var(--bg-hover)', border: '1px solid var(--border)'
                }}>
                    <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8 }}>DEMO CREDENTIALS</p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                        {[
                            { role: 'Admin', user: 'admin', pass: 'admin123' },
                            { role: 'Operator 1', user: 'operator1', pass: 'op1pass' },
                            { role: 'Operator 2', user: 'operator2', pass: 'op2pass' },
                        ].map(c => (
                            <button
                                key={c.user}
                                onClick={() => { setUsername(c.user); setPassword(c.pass); }}
                                style={{
                                    display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                                    background: 'none', border: '1px solid var(--border)', borderRadius: 6,
                                    padding: '6px 10px', cursor: 'pointer', color: 'var(--text-secondary)',
                                    fontSize: 12, transition: 'all 0.2s'
                                }}
                                onMouseEnter={e => (e.currentTarget.style.borderColor = '#6366f1')}
                                onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
                            >
                                <span style={{ fontWeight: 600, color: 'var(--text-primary)' }}>{c.role}</span>
                                <span style={{ fontFamily: 'monospace' }}>{c.user} / {c.pass}</span>
                            </button>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
