import React from 'react';
import { useClerk } from '@clerk/clerk-react';
import { NavLink } from 'react-router-dom';
import '../../styles/shared.css';

export const EnterpriseLayout = ({ children, title }) => {
    const { signOut } = useClerk();

    const linkStyle = ({ isActive }) => ({
        color: isActive ? '#ec4899' : 'var(--white)',
        textDecoration: 'none',
        fontWeight: isActive ? '600' : '400',
        padding: '10px 15px',
        borderRadius: '10px',
        background: isActive ? 'rgba(236, 72, 153, 0.1)' : 'transparent',
        transition: 'all 0.2s ease',
        display: 'block'
    });

    return (
        <div className="base-background" style={{ display: 'flex', minHeight: '100vh', fontFamily: 'Inter, sans-serif' }}>
            <aside className="glass-card" style={{ width: '250px', margin: '20px', padding: '20px', display: 'flex', flexDirection: 'column', border: '1px solid rgba(255, 255, 255, 0.1)' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '40px', paddingLeft: '10px' }}>
                    <div className="node-circle purple" style={{ width: '30px', height: '30px', border: '2px solid rgba(255,255,255,0.5)' }}></div>
                    <h2 style={{ color: 'var(--white)', margin: 0, fontSize: '1.2rem', fontWeight: 'bold', letterSpacing: '1px' }}>
                        YDKY <span style={{ color: 'var(--primary-purple)' }}>ENT</span>
                    </h2>
                </div>
                
                <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <NavLink to="/admin/overview" style={linkStyle}>Overview</NavLink>
                    <NavLink to="/admin/invites" style={linkStyle}>Invite Center</NavLink>
                    <NavLink to="/admin/employees" style={linkStyle}>Employees</NavLink>
                </nav>
                
                <div style={{ marginTop: 'auto' }}>
                    <button 
                        onClick={() => signOut()} 
                        style={{ 
                            background: 'rgba(255, 255, 255, 0.05)', 
                            border: '1px solid rgba(255, 255, 255, 0.1)', 
                            color: 'var(--white)', 
                            padding: '12px', 
                            width: '100%', 
                            borderRadius: '10px', 
                            cursor: 'pointer',
                            transition: 'all 0.2s ease'
                        }}
                        onMouseOver={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.1)'}
                        onMouseOut={(e) => e.target.style.background = 'rgba(255, 255, 255, 0.05)'}
                    >
                        Sign Out
                    </button>
                </div>
            </aside>
            <main style={{ flex: 1, padding: '40px 40px 40px 20px', overflowY: 'auto' }}>
                <header style={{ marginBottom: '30px', borderBottom: '1px solid rgba(255, 255, 255, 0.1)', paddingBottom: '20px' }}>
                    <h1 style={{ fontSize: '2rem', fontWeight: 'bold', background: 'linear-gradient(135deg, #fff, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                        {title}
                    </h1>
                </header>
                {children}
            </main>
        </div>
    );
};
