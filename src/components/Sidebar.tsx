'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';

const NAV = [
    { href: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
    { href: '/dashboard/meters-received', icon: 'received', label: 'Meters Received' },
    { href: '/dashboard/records', icon: 'data', label: 'Data Retrieval Report' },
    { href: '/dashboard/activity', icon: 'lab', label: 'Lab Activity' },
    { href: '/dashboard/entry', icon: 'daily', label: 'Daily Site Checking' },
    { href: '/dashboard/reports', icon: 'monthly', label: 'Monthly Site Checking' },
    { href: '/dashboard/print', icon: 'tcp', label: 'TCPs / MDI Meters' },
    { href: '/dashboard/settings', icon: 'special', label: 'Special Cases Checking' },
    { href: '/dashboard/users', icon: 'vehicle', label: 'Vehicle Log Book', adminOnly: true },
    { href: '/dashboard/activity', icon: 'future', label: 'Future Module', hasArrow: true },
];

// SVG icons matching the reference image style
function NavIcon({ type }: { type: string }) {
    const s = { width: 18, height: 18, fill: 'currentColor' };
    switch (type) {
        case 'dashboard': return (
            <svg {...s} viewBox="0 0 24 24"><path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" /></svg>
        );
        case 'received': return (
            <svg {...s} viewBox="0 0 24 24"><path d="M19 3H5c-1.1 0-2 .9-2 2v3h2V5h14v14H5v-3H3v3c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z" /><path d="M11 16l4-4-4-4v3H3v2h8v3z" /></svg>
        );
        case 'data': return (
            <svg {...s} viewBox="0 0 24 24"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8l-6-6zm-1 1.5L18.5 9H13V3.5zM6 20V4h5v7h7v9H6z" /><path d="M8 12h8v1.5H8zm0 3.5h8V17H8zm0 3.5h5V20.5H8z" /></svg>
        );
        case 'lab': return (
            <svg {...s} viewBox="0 0 24 24"><path d="M7 2v2h1v14a4 4 0 0 0 8 0V4h1V2H7zm6 14a2 2 0 1 1-4 0V4h4v12zM9 6h6v2H9z" /></svg>
        );
        case 'daily': return (
            <svg {...s} viewBox="0 0 24 24"><path d="M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z" /></svg>
        );
        case 'monthly': return (
            <svg {...s} viewBox="0 0 24 24"><path d="M19 3h-1V1h-2v2H8V1H6v2H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm0 16H5V8h14v11zM7 10h5v5H7z" /></svg>
        );
        case 'tcp': return (
            <svg {...s} viewBox="0 0 24 24"><path d="M13 2.05V4.06c3.4.49 6 3.39 6 6.94 0 3.21-1.81 6-4.5 7.5L13 17v5h5l-1.78-1.78C18.41 18.63 20 15.5 20 12c0-4.42-3.05-8.13-7-8.95zm-2 0C7.05 2.87 4 6.58 4 11c0 3.5 1.59 6.63 4.5 9.22L7 22h5v-5l-1.5 1.44C8.81 17 7 14.21 7 11c0-3.55 2.6-6.45 6-6.94V2.05z" /></svg>
        );
        case 'special': return (
            <svg {...s} viewBox="0 0 24 24"><path d="M12 1L3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4zm-2 16l-4-4 1.41-1.41L10 14.17l6.59-6.59L18 9l-8 8z" /></svg>
        );
        case 'vehicle': return (
            <svg {...s} viewBox="0 0 24 24"><path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5H15V3H9v2H6.5c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.85 7h10.29l1.08 3.11H5.77L6.85 7zM19 17H5v-5h14v5zm-2-2.5c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zm-10 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5z" /></svg>
        );
        case 'future': return (
            <svg {...s} viewBox="0 0 24 24"><path d="M19 13H13v6h-2v-6H5v-2h6V5h2v6h6v2z" /></svg>
        );
        default: return <svg {...s} viewBox="0 0 24 24"><circle cx="12" cy="12" r="6" /></svg>;
    }
}

interface Props {
    collapsed: boolean;
    mobileOpen: boolean;
    onCloseMobile: () => void;
}

export default function Sidebar({ collapsed, mobileOpen, onCloseMobile }: Props) {
    const pathname = usePathname();
    const { user, logout, isAdmin } = useAuth();
    const router = useRouter();

    const handleLogout = () => {
        logout();
        router.push('/login');
    };

    return (
        <aside className={`sidebar${collapsed ? ' collapsed' : ''}${mobileOpen ? ' mobile-open' : ''}`}>
            {/* Header — M&T IESCO ERP logo */}
            <div className="sidebar-header">
                <div className="logo-wrap">
                    <div className="logo-icon-wrap">
                        <svg width="28" height="28" viewBox="0 0 40 40" fill="none">
                            <circle cx="20" cy="20" r="20" fill="rgba(255,255,255,0.15)" />
                            <circle cx="20" cy="20" r="14" stroke="white" strokeWidth="2" fill="none" />
                            <circle cx="20" cy="20" r="6" fill="white" />
                            <path d="M20 6 L20 10" stroke="white" strokeWidth="2" strokeLinecap="round" />
                            <path d="M20 30 L20 34" stroke="white" strokeWidth="2" strokeLinecap="round" />
                            <path d="M6 20 L10 20" stroke="white" strokeWidth="2" strokeLinecap="round" />
                            <path d="M30 20 L34 20" stroke="white" strokeWidth="2" strokeLinecap="round" />
                        </svg>
                    </div>
                    <div className="logo-text">
                        <span className="logo-title">M&amp;T</span>
                        <span className="logo-sub">IESCO ERP</span>
                    </div>
                </div>
            </div>

            {/* Nav */}
            <nav className="sidebar-nav">
                {NAV.map(item => {
                    if ((item as any).adminOnly && !isAdmin) return null;
                    const active = pathname === item.href || (item.href !== '/dashboard' && pathname.startsWith(item.href + '/'));
                    // Special Cases Checking is the highlighted active in the reference
                    const isSpecial = item.icon === 'special';
                    return (
                        <Link
                            key={item.href + item.label}
                            href={item.href}
                            className={`nav-link${active ? ' active' : ''}${isSpecial && active ? ' nav-special' : ''}`}
                            onClick={onCloseMobile}
                        >
                            <span className="nav-icon"><NavIcon type={item.icon} /></span>
                            <span className="nav-label">{item.label}</span>
                            {(item as any).hasArrow && <span className="nav-arrow">›</span>}
                        </Link>
                    );
                })}
            </nav>

            {/* Footer — Admin Control Panel */}
            <div className="sidebar-footer">
                <div className="user-card">
                    <div className="user-avatar">
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="white">
                            <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
                        </svg>
                    </div>
                    <div className="user-info-text">
                        <div className="user-name-text">{user?.name || 'Admin'}</div>
                        <div className="user-role-text">Control Panel</div>
                    </div>
                    <button className="logout-icon" onClick={handleLogout} title="Logout">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M10.09 15.59L11.5 17l5-5-5-5-1.41 1.41L12.67 11H3v2h9.67l-2.58 2.59zM19 3H5c-1.11 0-2 .9-2 2v4h2V5h14v14H5v-4H3v4c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2z" />
                        </svg>
                    </button>
                </div>
            </div>
        </aside>
    );
}
