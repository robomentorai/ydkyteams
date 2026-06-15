import React from 'react';
import { useClerk, SignIn } from '@clerk/clerk-react';

export const AdminLogin = () => {
    return (
        <div style={{ display: 'flex', minHeight: '100vh', background: '#111827', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ textAlign: 'center' }}>
                <h1 style={{ color: '#A855F7', marginBottom: '20px' }}>YDKY Enterprise Admin Login</h1>
                <SignIn fallbackRedirectUrl="/admin/overview" />
            </div>
        </div>
    );
};
