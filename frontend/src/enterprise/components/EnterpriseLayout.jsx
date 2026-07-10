import React from 'react';
import { useClerk, UserButton } from '@clerk/clerk-react';
import { NavLink } from 'react-router-dom';
import { useAdmin } from '../hooks/AdminContext';
import '../../styles/shared.css';

export const EnterpriseLayout = ({ children, title }) => {
    const { signOut } = useClerk();
    const { admin, organizations } = useAdmin();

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
            <aside className="glass-card" style={{ width: '260px', margin: '20px', padding: '20px', display: 'flex', flexDirection: 'column', border: '1px solid rgba(255, 255, 255, 0.1)', flexShrink: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '25px', paddingLeft: '10px' }}>
                    <div className="node-circle purple" style={{ width: '30px', height: '30px', border: '2px solid rgba(255,255,255,0.5)' }}></div>
                    <h2 style={{ color: 'var(--white)', margin: 0, fontSize: '1.2rem', fontWeight: 'bold', letterSpacing: '1px' }}>
                        YDKY <span style={{ color: 'var(--primary-purple)' }}>ENT</span>
                    </h2>
                </div>

                {admin && (
                    <div style={{ marginBottom: '20px', padding: '12px 15px', background: 'rgba(255, 255, 255, 0.03)', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.06)' }}>
                        <div style={{ color: '#9CA3AF', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1px', fontWeight: '600' }}>Workspace</div>
                        <div style={{ color: 'white', fontWeight: 'bold', fontSize: '0.95rem', margin: '4px 0', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                            {admin.organization_name}
                        </div>
                        {organizations.length > 1 ? (
                            <NavLink 
                                to="/admin/select-organization" 
                                style={{ color: '#A855F7', fontSize: '0.8rem', textDecoration: 'none', display: 'inline-block', marginTop: '4px' }}
                            >
                                Switch Workspace &rarr;
                            </NavLink>
                        ) : (
                            <NavLink 
                                to="/admin/select-organization" 
                                style={{ color: '#A855F7', fontSize: '0.8rem', textDecoration: 'none', display: 'inline-block', marginTop: '4px' }}
                            >
                                Create Workspace &rarr;
                            </NavLink>
                        )}
                    </div>
                )}
                
                <div style={{ flex: 1, overflowY: 'auto', marginBottom: '20px' }}>
                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1.5px', fontWeight: 'bold', margin: '15px 0 8px 10px' }}>Platform</div>
                    <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <NavLink to="/admin/overview" style={linkStyle}>Overview</NavLink>
                        <NavLink to="/admin/analytics" style={linkStyle}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span>Team Analytics</span>
                                <span style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.08)', padding: '2px 6px', borderRadius: '4px', color: 'rgba(255,255,255,0.4)' }}>Soon</span>
                            </div>
                        </NavLink>
                        <NavLink to="/admin/employees" style={linkStyle}>Employees</NavLink>
                        <NavLink to="/admin/insights" style={linkStyle}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span>Insights</span>
                                <span style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.08)', padding: '2px 6px', borderRadius: '4px', color: 'rgba(255,255,255,0.4)' }}>Soon</span>
                            </div>
                        </NavLink>
                    </nav>

                    <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '1.5px', fontWeight: 'bold', margin: '25px 0 8px 10px' }}>Management</div>
                    <nav style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                        <NavLink to="/admin/invites" style={linkStyle}>Invite Center</NavLink>
                        <NavLink to="/admin/reports" style={linkStyle}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span>Reports</span>
                                <span style={{ fontSize: '0.65rem', background: 'rgba(255,255,255,0.08)', padding: '2px 6px', borderRadius: '4px', color: 'rgba(255,255,255,0.4)' }}>Soon</span>
                            </div>
                        </NavLink>
                        <NavLink to="/admin/settings" style={linkStyle}>Settings</NavLink>
                    </nav>
                </div>
                
                <div style={{ marginTop: 'auto', borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: '20px' }}>
                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '10px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '15px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', color: 'var(--white-semi)', marginBottom: '8px' }}>
                            <span>Plan: <strong>Standard</strong></span>
                            <span>25/100 Seats</span>
                        </div>
                        <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden', marginBottom: '12px' }}>
                            <div style={{ width: '25%', height: '100%', background: 'linear-gradient(90deg, #A855F7, #EC4899)', borderRadius: '3px' }}></div>
                        </div>
                        <button 
                            disabled 
                            style={{ width: '100%', padding: '8px', background: 'rgba(168, 85, 247, 0.15)', border: '1px solid var(--primary-purple)', color: 'white', borderRadius: '6px', fontSize: '0.8rem', fontWeight: 'bold', cursor: 'not-allowed', opacity: 0.7 }}
                        >
                            Upgrade Plan
                        </button>
                    </div>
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
            <main style={{ flex: 1, padding: '20px 40px 40px 25px', overflowY: 'auto', display: 'flex', flexDirection: 'column' }}>
                <header style={{ 
                    display: 'flex', 
                    justifyContent: 'space-between', 
                    alignItems: 'center', 
                    marginBottom: '35px', 
                    borderBottom: '1px solid rgba(255, 255, 255, 0.08)', 
                    paddingBottom: '20px',
                    gap: '20px',
                    flexWrap: 'wrap'
                }}>
                    <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <h1 style={{ fontSize: '2rem', fontWeight: 'bold', margin: 0, background: 'linear-gradient(135deg, #fff, #a855f7)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>
                            {title}
                        </h1>
                        <span style={{ color: 'var(--white-semi)', fontSize: '0.85rem', marginTop: '4px' }}>
                            {new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '20px' }}>
                        {/* Search Bar Placeholder */}
                        <div style={{ position: 'relative', width: '220px' }}>
                            <input 
                                type="text" 
                                placeholder="Search everything..." 
                                disabled
                                style={{ 
                                    width: '100%', 
                                    padding: '10px 15px 10px 35px', 
                                    background: 'rgba(0, 0, 0, 0.2)', 
                                    border: '1px solid rgba(255, 255, 255, 0.08)', 
                                    borderRadius: '20px', 
                                    color: 'white', 
                                    fontSize: '0.85rem',
                                    cursor: 'not-allowed'
                                }} 
                            />
                            <span style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: 'rgba(255,255,255,0.4)', fontSize: '0.9rem' }}>🔍</span>
                        </div>

                        {/* Notification Bell Placeholder */}
                        <div style={{ 
                            width: '38px', 
                            height: '38px', 
                            background: 'rgba(255,255,255,0.03)', 
                            borderRadius: '50%', 
                            display: 'flex', 
                            alignItems: 'center', 
                            justifyContent: 'center', 
                            border: '1px solid rgba(255,255,255,0.08)',
                            cursor: 'pointer',
                            position: 'relative'
                        }}>
                            <span style={{ fontSize: '1.1rem' }}>🔔</span>
                            <span style={{ position: 'absolute', top: '2px', right: '2px', width: '8px', height: '8px', background: '#EC4899', borderRadius: '50%' }}></span>
                        </div>

                        {/* Admin profile drop-down (Clerk UserButton) */}
                        <div style={{ borderLeft: '1px solid rgba(255, 255, 255, 0.1)', paddingLeft: '20px', display: 'flex', alignItems: 'center', gap: '10px' }}>
                            <UserButton afterSignOutUrl="/login" />
                        </div>
                    </div>
                </header>
                {children}
            </main>
        </div>
    );
};

