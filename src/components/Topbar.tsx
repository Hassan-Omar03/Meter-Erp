'use client';
import { usePathname } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useEffect, useState } from 'react';

interface Props {
    theme: 'dark' | 'light';
    toggleTheme: () => void;
    onToggleSidebar: () => void;
    onToggleMobile: () => void;
}

export default function Topbar({ theme, toggleTheme, onToggleSidebar, onToggleMobile }: Props) {
    const pathname = usePathname();
    const { user } = useAuth();
    const [searchVal, setSearchVal] = useState('');

    const pageTitle = pathname === '/dashboard' ? 'ERP Dashboard'
        : pathname.includes('records') ? 'Data Retrieval Report'
            : pathname.includes('entry') ? 'Data Entry'
                : pathname.includes('reports') ? 'Analytics & Reports'
                    : pathname.includes('print') ? 'Printable Performa'
                        : pathname.includes('users') ? 'User Management'
                            : pathname.includes('activity') ? 'Activity Log'
                                : pathname.includes('settings') ? 'Settings'
                                    : 'ERP Dashboard';

    return (
        <div className="topbar">
            {/* Left: logo area + title */}
            <div className="topbar-left">
                <button className="topbar-hamburger" onClick={onToggleSidebar} title="Toggle Sidebar">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M3 18h18v-2H3v2zm0-5h18v-2H3v2zm0-7v2h18V6H3z" />
                    </svg>
                </button>
                <div className="topbar-title-section">
                    <h1 className="topbar-title">{pageTitle}</h1>
                </div>
            </div>

            {/* Center: Search */}
            <div className="topbar-search-wrap">
                <div className="topbar-search-box">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" style={{ color: '#94a3b8', flexShrink: 0 }}>
                        <path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z" />
                    </svg>
                    <input
                        className="topbar-search-input"
                        type="text"
                        placeholder="Unique |Reference N↑ 4digits 扌有 | 乙乙#, Meter No扌#"
                        value={searchVal}
                        onChange={e => setSearchVal(e.target.value)}
                    />
                    <button className="topbar-search-btn">
                        Search
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" style={{ marginLeft: 4 }}>
                            <path d="M7 10l5 5 5-5z" />
                        </svg>
                    </button>
                </div>
                <button className="topbar-settings-icon" title="Settings">
                    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M19.14 12.94c.04-.3.06-.61.06-.94 0-.32-.02-.64-.07-.94l2.03-1.58c.18-.14.23-.41.12-.61l-1.92-3.32c-.12-.22-.37-.29-.59-.22l-2.39.96c-.5-.38-1.03-.7-1.62-.94l-.36-2.54c-.04-.24-.24-.41-.48-.41h-3.84c-.24 0-.43.17-.47.41l-.36 2.54c-.59.24-1.13.57-1.62.94l-2.39-.96c-.22-.08-.47 0-.59.22L2.74 8.87c-.12.21-.08.47.12.61l2.03 1.58c-.05.3-.09.63-.09.94s.02.64.07.94l-2.03 1.58c-.18.14-.23.41-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54c.59-.24 1.13-.56 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32c.12-.22.07-.47-.12-.61l-2.01-1.58zM12 15.6c-1.98 0-3.6-1.62-3.6-3.6s1.62-3.6 3.6-3.6 3.6 1.62 3.6 3.6-1.62 3.6-3.6 3.6z" />
                    </svg>
                </button>
            </div>

            {/* Right: Admin */}
            <div className="topbar-right">
                <div className="topbar-admin-card">
                    <div className="topbar-admin-avatar">
                        <svg width="22" height="22" viewBox="0 0 24 24" fill="white">
                            <path d="M12 12c2.7 0 4.8-2.1 4.8-4.8S14.7 2.4 12 2.4 7.2 4.5 7.2 7.2 9.3 12 12 12zm0 2.4c-3.2 0-9.6 1.6-9.6 4.8v2.4h19.2v-2.4c0-3.2-6.4-4.8-9.6-4.8z" />
                        </svg>
                    </div>
                    <div className="topbar-admin-info">
                        <div className="topbar-admin-name">{user?.name || 'Admin'}</div>
                        <div className="topbar-admin-role">Control Panel</div>
                    </div>
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="white" style={{ opacity: 0.8, marginLeft: 4 }}>
                        <path d="M7 10l5 5 5-5z" />
                    </svg>
                </div>
            </div>
        </div>
    );
}
