'use client';
import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User, sessionDB, usersDB, activityDB, seedDefaultData } from '@/lib/db';
import { useRouter } from 'next/navigation';

interface AuthCtx {
    user: User | null;
    login: (username: string, password: string) => boolean;
    logout: () => void;
    isAdmin: boolean;
}

const AuthContext = createContext<AuthCtx>({
    user: null,
    login: () => false,
    logout: () => { },
    isAdmin: false,
});

export function AuthProvider({ children }: { children: ReactNode }) {
    const [user, setUser] = useState<User | null>(null);
    const router = useRouter();

    useEffect(() => {
        seedDefaultData();
        const u = sessionDB.get();
        if (u) setUser(u);
    }, []);

    const login = (username: string, password: string): boolean => {
        const u = usersDB.authenticate(username, password);
        if (u) {
            sessionDB.set(u);
            activityDB.log(u.name, 'LOGIN', `${u.name} logged in`);
            setUser(u);
            return true;
        }
        return false;
    };

    const logout = () => {
        if (user) activityDB.log(user.name, 'LOGOUT', `${user.name} logged out`);
        sessionDB.clear();
        setUser(null);
        router.push('/login');
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, isAdmin: user?.role === 'admin' }}>
            {children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
