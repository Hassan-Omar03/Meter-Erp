'use client';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import Sidebar from '@/components/Sidebar';
import Topbar from '@/components/Topbar';

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    const { user } = useAuth();
    const router = useRouter();
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [theme, setTheme] = useState<'dark' | 'light'>('dark');

    useEffect(() => {
        const saved = localStorage.getItem('erp_theme') as 'dark' | 'light' || 'dark';
        setTheme(saved);
        document.body.className = `theme-${saved}`;
    }, []);

    useEffect(() => {
        if (!user) router.push('/login');
    }, [user, router]);

    const toggleTheme = () => {
        const next = theme === 'dark' ? 'light' : 'dark';
        setTheme(next);
        document.body.className = `theme-${next}`;
        localStorage.setItem('erp_theme', next);
    };

    if (!user) return (
        <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: 32, animation: 'pulse 1s infinite' }}>⚡</div>
        </div>
    );

    return (
        <>
            <Sidebar collapsed={collapsed} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
            <main className={`main-content${collapsed ? ' collapsed' : ''}`}>
                <Topbar
                    theme={theme}
                    toggleTheme={toggleTheme}
                    onToggleSidebar={() => setCollapsed(c => !c)}
                    onToggleMobile={() => setMobileOpen(o => !o)}
                />
                <div className="page-body">
                    {children}
                </div>
            </main>
            {mobileOpen && (
                <div
                    onClick={() => setMobileOpen(false)}
                    style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', zIndex: 49 }}
                />
            )}
        </>
    );
}
