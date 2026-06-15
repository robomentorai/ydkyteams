import React, { useState, useEffect } from 'react';
import { EnterpriseLayout } from '../components/EnterpriseLayout';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';
import { useAdmin } from '../hooks/AdminContext';

export const InviteCenterPage = () => {
    const [invites, setInvites] = useState([]);
    const [email, setEmail] = useState('');
    const [type, setType] = useState('candidate');
    const [createdInvite, setCreatedInvite] = useState(null);
    const { admin } = useAdmin();

    const loadInvites = () => {
        if (!admin?.organization_id) return;
        fetchEnterprise(`/invites?organization_id=${admin.organization_id}`)
            .then(res => { if (res.success) setInvites(res.invites); });
    };

    useEffect(() => { loadInvites(); }, [admin]);

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!admin?.organization_id || !admin?.id) return;
        const res = await fetchEnterprise('/invites', {
            method: 'POST',
            body: JSON.stringify({
                organization_id: admin.organization_id,
                admin_id: admin.id,
                email,
                participant_type: type
            })
        });
        if (res.success) {
            setEmail('');
            loadInvites();
            setCreatedInvite(res.invite);
        } else {
            alert(res.error);
        }
    };

    return (
        <EnterpriseLayout title="Invite Center">
            <div className="glass-card-light" style={{ padding: '30px', marginBottom: '40px' }}>
                <form onSubmit={handleCreate} style={{ display: 'flex', gap: '20px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                    <div style={{ flex: '1', minWidth: '250px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', color: 'var(--white-semi)', fontSize: '0.9rem' }}>Email Address</label>
                        <input 
                            type="email" 
                            value={email} 
                            onChange={e => setEmail(e.target.value)} 
                            required 
                            placeholder="candidate@example.com"
                            style={{ 
                                width: '100%', padding: '12px 15px', background: 'rgba(0,0,0,0.3)', 
                                border: '1px solid rgba(255,255,255,0.1)', color: 'white', 
                                borderRadius: '8px', outline: 'none'
                            }} 
                            onFocus={(e) => e.target.style.border = '1px solid var(--primary-purple)'}
                            onBlur={(e) => e.target.style.border = '1px solid rgba(255,255,255,0.1)'}
                        />
                    </div>
                    <div style={{ width: '200px' }}>
                        <label style={{ display: 'block', marginBottom: '8px', color: 'var(--white-semi)', fontSize: '0.9rem' }}>Assessment Type</label>
                        <select 
                            value={type} 
                            onChange={e => setType(e.target.value)} 
                            style={{ 
                                width: '100%', padding: '12px 15px', background: 'rgba(0,0,0,0.3)', 
                                border: '1px solid rgba(255,255,255,0.1)', color: 'white', 
                                borderRadius: '8px', outline: 'none', appearance: 'none'
                            }}
                            onFocus={(e) => e.target.style.border = '1px solid var(--primary-purple)'}
                            onBlur={(e) => e.target.style.border = '1px solid rgba(255,255,255,0.1)'}
                        >
                            <option value="candidate" style={{background: '#1F2937'}}>Candidate</option>
                            <option value="employee" style={{background: '#1F2937'}}>Employee</option>
                        </select>
                    </div>
                    <button type="submit" className="primary-button" style={{ padding: '12px 25px', borderRadius: '8px', fontSize: '1rem' }}>
                        Create Invite
                    </button>
                </form>
            </div>

            <div className="glass-card" style={{ padding: '20px', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--white-semi)', fontSize: '0.9rem' }}>
                            <th style={{ padding: '15px' }}>Email</th>
                            <th style={{ padding: '15px' }}>Type</th>
                            <th style={{ padding: '15px' }}>Status</th>
                            <th style={{ padding: '15px' }}>Link</th>
                        </tr>
                    </thead>
                    <tbody>
                        {invites.length === 0 ? (
                            <tr>
                                <td colSpan="4" style={{ padding: '30px', textAlign: 'center', color: 'var(--white-semi)' }}>No invites sent yet.</td>
                            </tr>
                        ) : invites.map(inv => (
                            <tr key={inv.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                <td style={{ padding: '15px' }}>{inv.email}</td>
                                <td style={{ padding: '15px' }}>
                                    <span style={{ 
                                        background: 'rgba(255,255,255,0.1)', padding: '4px 10px', 
                                        borderRadius: '20px', fontSize: '0.8rem', textTransform: 'capitalize' 
                                    }}>
                                        {inv.participant_type}
                                    </span>
                                </td>
                                <td style={{ padding: '15px' }}>
                                    <span style={{ 
                                        color: inv.status === 'completed' ? '#10B981' : (inv.status === 'started' ? '#F59E0B' : '#A855F7'),
                                        fontWeight: 'bold', textTransform: 'capitalize', fontSize: '0.9rem'
                                    }}>
                                        {inv.status}
                                    </span>
                                </td>
                                <td style={{ padding: '15px' }}>
                                    <button 
                                        onClick={() => navigator.clipboard.writeText(`${window.location.origin}/assessment/${inv.token}`)}
                                        style={{
                                            background: 'transparent', border: '1px solid var(--accent-blue)', color: 'var(--accent-blue)',
                                            padding: '6px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.85rem',
                                            transition: 'all 0.2s ease'
                                        }}
                                        onMouseOver={(e) => { e.target.style.background = 'var(--accent-blue)'; e.target.style.color = 'white'; }}
                                        onMouseOut={(e) => { e.target.style.background = 'transparent'; e.target.style.color = 'var(--accent-blue)'; }}
                                    >
                                        Copy Link
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>

            {/* Success Modal */}
            {createdInvite && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', backdropFilter: 'blur(5px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
                    <div className="glass-card" style={{ padding: '40px', width: '90%', maxWidth: '500px', textAlign: 'center', position: 'relative' }}>
                        <div className="node-circle blue" style={{ margin: '0 auto 20px auto', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', color: 'white' }}>
                            ✓
                        </div>
                        <h2 style={{ marginBottom: '10px', color: 'white' }}>Invite Created!</h2>
                        <p style={{ color: 'var(--white-semi)', marginBottom: '30px' }}>
                            You have successfully generated an invite link for <strong style={{color: 'white'}}>{createdInvite.email}</strong>.
                        </p>
                        
                        <div style={{ background: 'rgba(0,0,0,0.4)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.1)', marginBottom: '25px', wordBreak: 'break-all', color: 'var(--accent-blue)', fontSize: '0.9rem', fontFamily: 'monospace' }}>
                            {`${window.location.origin}/assessment/${createdInvite.token}`}
                        </div>
                        
                        <div style={{ display: 'flex', gap: '15px', justifyContent: 'center' }}>
                            <button 
                                className="primary-button" 
                                onClick={() => {
                                    navigator.clipboard.writeText(`${window.location.origin}/assessment/${createdInvite.token}`);
                                    alert('Link copied to clipboard!');
                                }}
                            >
                                Copy Link
                            </button>
                            <button 
                                style={{ background: 'transparent', border: '1px solid rgba(255,255,255,0.2)', color: 'white', padding: '10px 20px', borderRadius: '25px', cursor: 'pointer', fontWeight: 'bold' }} 
                                onClick={() => setCreatedInvite(null)}
                            >
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </EnterpriseLayout>
    );
};
