'use client';
import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { sessionDB } from '@/lib/db';

export default function HomePage() {
  const router = useRouter();
  useEffect(() => {
    const user = sessionDB.get();
    if (user) {
      router.replace('/dashboard');
    } else {
      router.replace('/login');
    }
  }, [router]);

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'var(--bg-primary)' }}>
      <div style={{ fontSize: 48, animation: 'pulse 1s infinite' }}>⚡</div>
    </div>
  );
}
