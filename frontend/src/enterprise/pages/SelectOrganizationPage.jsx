import React, { useState } from 'react';
import { useAdmin } from '../hooks/AdminContext';
import { useClerk } from '@clerk/clerk-react';
import { useNavigate } from 'react-router-dom';

export const SelectOrganizationPage = () => {
    const { organizations, selectOrganization, createOrganization } = useAdmin();
    const { signOut } = useClerk();
    const navigate = useNavigate();
    const [newOrgName, setNewOrgName] = useState('');
    const [creating, setCreating] = useState(false);
    const [createError, setCreateError] = useState('');

    const handleSelect = (orgId) => {
        selectOrganization(orgId);
        navigate('/admin/overview');
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!newOrgName.trim()) return;
        setCreating(true);
        setCreateError('');

        const res = await createOrganization(newOrgName);
        if (res.success) {
            navigate('/admin/overview');
        } else {
            setCreateError(res.error || 'Failed to create organization');
            setCreating(false);
        }
    };

    return (
        <div className="base-background" style={{ 
            display: 'flex', 
            minHeight: '100vh', 
            alignItems: 'center', 
            justifyContent: 'center', 
            padding: '20px',
            fontFamily: 'Inter, sans-serif',
            background: '#0B0F19'
        }}>
            <div className="glass-card" style={{ 
                width: '100%', 
                maxWidth: '520px', 
                padding: '40px', 
                borderRadius: '16px',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                background: 'rgba(17, 24, 39, 0.7)',
                backdropFilter: 'blur(20px)',
                boxShadow: '0 20px 50px rgba(0, 0, 0, 0.3)'
            }}>
                <div style={{ textAlign: 'center', marginBottom: '35px' }}>
                    <div className="node-circle purple" style={{ width: '40px', height: '40px', margin: '0 auto 15px', border: '2px solid rgba(255,255,255,0.4)' }}></div>
                    <h1 style={{ 
                        fontSize: '1.8rem', 
                        fontWeight: 'bold', 
                        color: 'white',
                        marginBottom: '8px'
                    }}>
                        YDKY <span style={{ color: 'var(--primary-purple)' }}>Enterprise</span>
                    </h1>
                    <p style={{ color: '#9CA3AF', fontSize: '0.95rem' }}>Select an organization or create a new workspace to begin.</p>
                </div>

                {organizations.length > 0 && (
                    <div style={{ marginBottom: '35px' }}>
                        <h3 style={{ 
                            fontSize: '0.85rem', 
                            color: '#9CA3AF', 
                            textTransform: 'uppercase', 
                            letterSpacing: '1px', 
                            marginBottom: '15px',
                            fontWeight: '600'
                        }}>
                            Your Workspaces
                        </h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {organizations.map((org) => (
                                <div 
                                    key={org.id} 
                                    onClick={() => handleSelect(org.organization_id)}
                                    style={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center', 
                                        padding: '16px 20px', 
                                        background: 'rgba(255, 255, 255, 0.03)', 
                                        border: '1px solid rgba(255, 255, 255, 0.06)',
                                        borderRadius: '10px',
                                        cursor: 'pointer',
                                        transition: 'all 0.2s ease-in-out'
                                    }}
                                    onMouseOver={(e) => {
                                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.06)';
                                        e.currentTarget.style.borderColor = 'rgba(168, 85, 247, 0.3)';
                                    }}
                                    onMouseOut={(e) => {
                                        e.currentTarget.style.background = 'rgba(255, 255, 255, 0.03)';
                                        e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.06)';
                                    }}
                                >
                                    <div>
                                        <div style={{ color: 'white', fontWeight: '600', fontSize: '1rem' }}>
                                            {org.organization_name}
                                        </div>
                                        <div style={{ color: '#6B7280', fontSize: '0.8rem', marginTop: '3px', textTransform: 'capitalize' }}>
                                            Role: {org.role}
                                        </div>
                                    </div>
                                    <div style={{ 
                                        color: 'var(--primary-purple)', 
                                        fontWeight: '600', 
                                        fontSize: '0.9rem',
                                        display: 'flex',
                                        alignItems: 'center',
                                        gap: '5px'
                                    }}>
                                        Enter &rarr;
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                )}

                <div style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)', paddingTop: '30px' }}>
                    <h3 style={{ 
                        fontSize: '0.85rem', 
                        color: '#9CA3AF', 
                        textTransform: 'uppercase', 
                        letterSpacing: '1px', 
                        marginBottom: '15px',
                        fontWeight: '600'
                    }}>
                        Create Workspace
                    </h3>
                    <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        <div>
                            <input 
                                type="text" 
                                placeholder="Organization Name (e.g. Acme Corp)" 
                                value={newOrgName}
                                onChange={(e) => setNewOrgName(e.target.value)}
                                disabled={creating}
                                style={{ 
                                    width: '100%', 
                                    padding: '14px 18px', 
                                    background: 'rgba(255, 255, 255, 0.02)', 
                                    border: '1px solid rgba(255, 255, 255, 0.1)', 
                                    borderRadius: '8px', 
                                    color: 'white',
                                    fontSize: '0.95rem',
                                    outline: 'none',
                                    transition: 'all 0.2s'
                                }}
                                onFocus={(e) => e.target.style.borderColor = '#A855F7'}
                                onBlur={(e) => e.target.style.borderColor = 'rgba(255, 255, 255, 0.1)'}
                            />
                        </div>

                        {createError && (
                            <div style={{ color: '#EF4444', fontSize: '0.85rem' }}>{createError}</div>
                        )}

                        <button 
                            type="submit" 
                            disabled={creating || !newOrgName.trim()}
                            style={{ 
                                padding: '14px', 
                                background: 'linear-gradient(135deg, var(--accent-blue), var(--primary-purple))', 
                                color: 'white', 
                                border: 'none', 
                                borderRadius: '8px', 
                                fontWeight: '600',
                                cursor: 'pointer',
                                transition: 'all 0.2s',
                                opacity: (creating || !newOrgName.trim()) ? 0.6 : 1
                            }}
                            onMouseOver={(e) => { if (!creating && newOrgName.trim()) e.target.style.transform = 'translateY(-1px)'; }}
                            onMouseOut={(e) => { e.target.style.transform = 'none'; }}
                        >
                            {creating ? 'Creating Workspace...' : 'Create & Enter'}
                        </button>
                    </form>
                </div>

                <div style={{ marginTop: '35px', textAlign: 'center' }}>
                    <button 
                        onClick={() => signOut()}
                        style={{ 
                            background: 'transparent', 
                            border: 'none', 
                            color: '#9CA3AF', 
                            cursor: 'pointer',
                            fontSize: '0.85rem',
                            textDecoration: 'underline'
                        }}
                    >
                        Sign Out of Clerk
                    </button>
                </div>
            </div>
        </div>
    );
};
