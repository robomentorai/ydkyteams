import React, { useState, useEffect } from 'react';
import { EnterpriseLayout } from '../components/EnterpriseLayout';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';
import { useAdmin } from '../hooks/AdminContext';

export const InviteCenterPage = () => {
    const [invites, setInvites] = useState([]);
    
    // Create Invite Form State
    const [email, setEmail] = useState('');
    const [name, setName] = useState('');
    const [type, setType] = useState('candidate');
    const [department, setDepartment] = useState('');
    const [location, setLocation] = useState('');
    const [roleTitle, setRoleTitle] = useState('');
    const [tagsInput, setTagsInput] = useState('');
    
    // Filter State
    const [filterStatus, setFilterStatus] = useState('');
    const [filterType, setFilterType] = useState('');
    const [filterDept, setFilterDept] = useState('');
    const [filterLoc, setFilterLoc] = useState('');
    const [filterRole, setFilterRole] = useState('');
    const [filterTag, setFilterTag] = useState('');

    const [createdInvite, setCreatedInvite] = useState(null);
    const { admin } = useAdmin();

    const loadInvites = () => {
        if (!admin?.organization_id) return;
        let url = `/invites?organization_id=${admin.organization_id}`;
        if (filterStatus) url += `&status=${filterStatus}`;
        if (filterType) url += `&participant_type=${filterType}`;
        if (filterDept) url += `&department=${encodeURIComponent(filterDept)}`;
        if (filterLoc) url += `&location=${encodeURIComponent(filterLoc)}`;
        if (filterRole) url += `&role_title=${encodeURIComponent(filterRole)}`;
        if (filterTag) url += `&tag=${encodeURIComponent(filterTag)}`;

        fetchEnterprise(url)
            .then(res => { if (res.success) setInvites(res.invites); });
    };

    useEffect(() => { loadInvites(); }, [admin, filterStatus, filterType, filterDept, filterLoc, filterRole, filterTag]);

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!admin?.organization_id || !admin?.id) return;
        
        const tags = tagsInput.split(',').map(t => t.trim()).filter(Boolean);
        
        const res = await fetchEnterprise('/invites', {
            method: 'POST',
            body: JSON.stringify({
                organization_id: admin.organization_id,
                admin_id: admin.id,
                email,
                name: name || null,
                participant_type: type,
                department: department || null,
                location: location || null,
                role_title: roleTitle || null,
                tags: tags.length > 0 ? tags : null
            })
        });
        
        if (res.success) {
            setEmail('');
            setName('');
            setDepartment('');
            setLocation('');
            setRoleTitle('');
            setTagsInput('');
            loadInvites();
            setCreatedInvite(res.invite);
        } else {
            alert(res.error);
        }
    };

    const handleResend = async (inviteId) => {
        if (!admin?.organization_id) return;
        const res = await fetchEnterprise(`/invites/${inviteId}/resend`, {
            method: 'POST',
            body: JSON.stringify({
                organization_id: admin.organization_id
            })
        });
        if (res.success) {
            alert(`Invite resent successfully to ${res.invite.email}!`);
            loadInvites();
        } else {
            alert(res.error);
        }
    };

    const handleCancel = async (inviteId) => {
        if (!admin?.organization_id) return;
        const res = await fetchEnterprise(`/invites/${inviteId}/cancel`, {
            method: 'POST',
            body: JSON.stringify({
                organization_id: admin.organization_id
            })
        });
        if (res.success) {
            loadInvites();
        } else {
            alert(res.error);
        }
    };

    const clearFilters = () => {
        setFilterStatus('');
        setFilterType('');
        setFilterDept('');
        setFilterLoc('');
        setFilterRole('');
        setFilterTag('');
    };

    return (
        <EnterpriseLayout title="Invite Center">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2.5fr', gap: '30px', alignItems: 'start' }}>
                
                {/* Create Invite Form */}
                <div className="glass-card" style={{ padding: '25px', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <h3 style={{ color: 'white', margin: '0 0 20px 0', fontSize: '1.2rem', fontWeight: 'bold' }}>Generate Invite</h3>
                    
                    <form onSubmit={handleCreate} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>Email Address *</label>
                            <input 
                                type="email" 
                                value={email} 
                                onChange={e => setEmail(e.target.value)} 
                                required 
                                placeholder="name@company.com"
                                style={{ width: '100%', padding: '10px 12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px' }} 
                            />
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>Full Name</label>
                            <input 
                                type="text" 
                                value={name} 
                                onChange={e => setName(e.target.value)} 
                                placeholder="John Doe"
                                style={{ width: '100%', padding: '10px 12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px' }} 
                            />
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>Assessment Type</label>
                            <select 
                                value={type} 
                                onChange={e => setType(e.target.value)} 
                                style={{ width: '100%', padding: '10px 12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px' }}
                            >
                                <option value="candidate">Candidate</option>
                                <option value="employee">Employee</option>
                            </select>
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>Department</label>
                            <input 
                                type="text" 
                                value={department} 
                                onChange={e => setDepartment(e.target.value)} 
                                placeholder="Engineering, Product..."
                                style={{ width: '100%', padding: '10px 12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px' }} 
                            />
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>Location</label>
                            <input 
                                type="text" 
                                value={location} 
                                onChange={e => setLocation(e.target.value)} 
                                placeholder="San Francisco, Remote..."
                                style={{ width: '100%', padding: '10px 12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px' }} 
                            />
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>Role Title</label>
                            <input 
                                type="text" 
                                value={roleTitle} 
                                onChange={e => setRoleTitle(e.target.value)} 
                                placeholder="Software Engineer..."
                                style={{ width: '100%', padding: '10px 12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px' }} 
                            />
                        </div>

                        <div>
                            <label style={{ display: 'block', marginBottom: '6px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>Tags (comma separated)</label>
                            <input 
                                type="text" 
                                value={tagsInput} 
                                onChange={e => setTagsInput(e.target.value)} 
                                placeholder="Q3-Hiring, FrontEnd"
                                style={{ width: '100%', padding: '10px 12px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px' }} 
                            />
                        </div>

                        <button type="submit" className="primary-button" style={{ padding: '12px', borderRadius: '6px', fontSize: '0.95rem', fontWeight: 'bold', marginTop: '10px' }}>
                            Generate Invite &rarr;
                        </button>
                    </form>
                </div>

                {/* Sent Invites List and Filters */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {/* Filters Bar */}
                    <div className="glass-card-light" style={{ padding: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                            <span style={{ color: 'white', fontWeight: '600', fontSize: '0.95rem' }}>Filter Workspace Invites</span>
                            <button onClick={clearFilters} style={{ background: 'transparent', border: 'none', color: '#EC4899', cursor: 'pointer', fontSize: '0.85rem' }}>
                                Clear Filters
                            </button>
                        </div>
                        
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '15px' }}>
                            <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ padding: '8px 10px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px', fontSize: '0.85rem' }}>
                                <option value="">All Statuses</option>
                                <option value="pending">Pending</option>
                                <option value="opened">Opened</option>
                                <option value="started">Started</option>
                                <option value="completed">Completed</option>
                                <option value="cancelled">Cancelled</option>
                            </select>

                            <select value={filterType} onChange={e => setFilterType(e.target.value)} style={{ padding: '8px 10px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px', fontSize: '0.85rem' }}>
                                <option value="">All Types</option>
                                <option value="candidate">Candidate</option>
                                <option value="employee">Employee</option>
                            </select>

                            <input type="text" placeholder="Department..." value={filterDept} onChange={e => setFilterDept(e.target.value)} style={{ padding: '8px 10px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px', fontSize: '0.85rem' }} />
                            <input type="text" placeholder="Location..." value={filterLoc} onChange={e => setFilterLoc(e.target.value)} style={{ padding: '8px 10px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px', fontSize: '0.85rem' }} />
                            <input type="text" placeholder="Role Title..." value={filterRole} onChange={e => setFilterRole(e.target.value)} style={{ padding: '8px 10px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px', fontSize: '0.85rem' }} />
                            <input type="text" placeholder="Tag..." value={filterTag} onChange={e => setFilterTag(e.target.value)} style={{ padding: '8px 10px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px', fontSize: '0.85rem' }} />
                        </div>
                    </div>

                    {/* Table */}
                    <div className="glass-card" style={{ padding: '20px', overflowX: 'auto', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--white-semi)', fontSize: '0.85rem' }}>
                                    <th style={{ padding: '12px' }}>Participant</th>
                                    <th style={{ padding: '12px' }}>Details</th>
                                    <th style={{ padding: '12px' }}>Tags</th>
                                    <th style={{ padding: '12px' }}>Status</th>
                                    <th style={{ padding: '12px' }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {invites.length === 0 ? (
                                    <tr>
                                        <td colSpan="5" style={{ padding: '30px', textAlign: 'center', color: 'var(--white-semi)' }}>No invites match these criteria.</td>
                                    </tr>
                                ) : invites.map(inv => (
                                    <tr key={inv.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.9rem' }}>
                                        <td style={{ padding: '12px' }}>
                                            <div style={{ color: 'white', fontWeight: 'bold' }}>{inv.name || 'Anonymous'}</div>
                                            <div style={{ color: 'var(--white-semi)', fontSize: '0.8rem' }}>{inv.email}</div>
                                        </td>
                                        <td style={{ padding: '12px' }}>
                                            <div style={{ textTransform: 'capitalize', color: '#EC4899', fontSize: '0.8rem', fontWeight: 'bold' }}>{inv.participant_type}</div>
                                            <div style={{ color: 'var(--white-semi)', fontSize: '0.8rem' }}>
                                                {inv.role_title && <span>{inv.role_title}</span>}
                                                {inv.department && <span> • {inv.department}</span>}
                                                {inv.location && <span> ({inv.location})</span>}
                                            </div>
                                        </td>
                                        <td style={{ padding: '12px' }}>
                                            <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                                                {inv.tags && inv.tags.map((t, idx) => (
                                                    <span key={idx} style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#A855F7', padding: '2px 6px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: '500' }}>
                                                        {t}
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        <td style={{ padding: '12px' }}>
                                            <span style={{ 
                                                background: inv.status === 'completed' ? 'rgba(16, 185, 129, 0.15)' : 
                                                            (inv.status === 'started' ? 'rgba(245, 158, 11, 0.15)' : 
                                                            (inv.status === 'cancelled' ? 'rgba(239, 68, 68, 0.15)' : 'rgba(168, 85, 247, 0.15)')),
                                                color: inv.status === 'completed' ? '#10B981' : 
                                                       (inv.status === 'started' ? '#F59E0B' : 
                                                       (inv.status === 'cancelled' ? '#EF4444' : '#A855F7')),
                                                padding: '4px 10px',
                                                borderRadius: '12px',
                                                fontWeight: 'bold',
                                                textTransform: 'capitalize',
                                                fontSize: '0.75rem'
                                            }}>
                                                {inv.status}
                                            </span>
                                        </td>
                                        <td style={{ padding: '12px' }}>
                                            <div style={{ display: 'flex', gap: '8px' }}>
                                                {inv.status !== 'completed' && inv.status !== 'cancelled' && (
                                                    <>
                                                        <button 
                                                            onClick={() => navigator.clipboard.writeText(`${window.location.origin}/assessment/${inv.token}`)}
                                                            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}
                                                        >
                                                            Copy Link
                                                        </button>
                                                        <button 
                                                            onClick={() => handleResend(inv.id)}
                                                            style={{ background: 'rgba(59, 130, 246, 0.15)', border: '1px solid var(--accent-blue)', color: 'var(--accent-blue)', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}
                                                        >
                                                            Resend
                                                        </button>
                                                        <button 
                                                            onClick={() => handleCancel(inv.id)}
                                                            style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #EF4444', color: '#EF4444', padding: '5px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.75rem' }}
                                                        >
                                                            Cancel
                                                        </button>
                                                    </>
                                                )}
                                                {inv.status === 'cancelled' && (
                                                    <span style={{ color: 'var(--white-semi)', fontSize: '0.8rem' }}>No Actions</span>
                                                )}
                                                {inv.status === 'completed' && (
                                                    <span style={{ color: '#10B981', fontSize: '0.85rem', fontWeight: '500' }}>Completed</span>
                                                )}
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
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

