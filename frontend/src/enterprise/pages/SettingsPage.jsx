import React from 'react';
import { EnterpriseLayout } from '../components/EnterpriseLayout';
import { useAdmin } from '../hooks/AdminContext';

export const SettingsPage = () => {
    const { admin } = useAdmin();

    return (
        <EnterpriseLayout title="Workspace Settings">
            <div className="glass-card" style={{ padding: '30px', maxWidth: '800px', margin: '0 auto', border: '1px solid rgba(255,255,255,0.1)' }}>
                <h2 style={{ color: 'white', marginBottom: '20px', fontSize: '1.5rem', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px' }}>Workspace Profile</h2>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div>
                        <label style={{ display: 'block', color: 'var(--white-semi)', marginBottom: '8px', fontSize: '0.9rem' }}>Workspace Name</label>
                        <input 
                            type="text" 
                            disabled 
                            value={admin?.organization_name || ''} 
                            style={{ width: '100%', padding: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', color: 'white', cursor: 'not-allowed' }}
                        />
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div>
                            <label style={{ display: 'block', color: 'var(--white-semi)', marginBottom: '8px', fontSize: '0.9rem' }}>Plan Level</label>
                            <input 
                                type="text" 
                                disabled 
                                value="Enterprise MVP" 
                                style={{ width: '100%', padding: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', color: 'white', cursor: 'not-allowed' }}
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', color: 'var(--white-semi)', marginBottom: '8px', fontSize: '0.9rem' }}>Available Seats</label>
                            <input 
                                type="text" 
                                disabled 
                                value="25 / 100 Seats Used" 
                                style={{ width: '100%', padding: '12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '8px', color: 'white', cursor: 'not-allowed' }}
                            />
                        </div>
                    </div>

                    <div style={{ marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px' }}>
                        <h3 style={{ color: 'white', fontSize: '1.2rem', marginBottom: '10px' }}>Organization Admins</h3>
                        <div style={{ background: 'rgba(0,0,0,0.2)', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', padding: '15px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <div>
                                <div style={{ color: 'white', fontWeight: 'bold' }}>{admin?.name || 'Administrator'}</div>
                                <div style={{ color: 'var(--white-semi)', fontSize: '0.85rem' }}>{admin?.email || 'admin@workspace.com'}</div>
                            </div>
                            <span style={{ background: 'rgba(168, 85, 247, 0.2)', color: '#A855F7', padding: '4px 10px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 'bold', textTransform: 'capitalize' }}>
                                {admin?.role || 'owner'}
                            </span>
                        </div>
                    </div>

                    <div style={{ marginTop: '30px', textAlign: 'right' }}>
                        <button disabled style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'rgba(255,255,255,0.3)', padding: '12px 24px', borderRadius: '8px', cursor: 'not-allowed', fontWeight: 'bold' }}>
                            Save Workspace Configuration
                        </button>
                    </div>
                </div>
            </div>
        </EnterpriseLayout>
    );
};
