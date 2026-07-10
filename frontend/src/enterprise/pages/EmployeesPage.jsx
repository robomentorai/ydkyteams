import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { EnterpriseLayout } from '../components/EnterpriseLayout';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';
import { useAdmin } from '../hooks/AdminContext';

export const EmployeesPage = () => {
    const [participants, setParticipants] = useState([]);
    
    // Filter State
    const [filterStatus, setFilterStatus] = useState('');
    const [filterType, setFilterType] = useState('');
    const [filterDept, setFilterDept] = useState('');
    const [filterLoc, setFilterLoc] = useState('');
    const [filterRole, setFilterRole] = useState('');
    const [filterTag, setFilterTag] = useState('');
    const [searchTerm, setSearchTerm] = useState('');

    const { admin } = useAdmin();
    const navigate = useNavigate();

    const loadParticipants = () => {
        if (!admin?.organization_id) return;
        
        let url = `/participants?organization_id=${admin.organization_id}`;
        if (filterStatus) url += `&status=${filterStatus}`;
        if (filterType) url += `&participant_type=${filterType}`;
        if (filterDept) url += `&department=${encodeURIComponent(filterDept)}`;
        if (filterLoc) url += `&location=${encodeURIComponent(filterLoc)}`;
        if (filterRole) url += `&role_title=${encodeURIComponent(filterRole)}`;
        if (filterTag) url += `&tag=${encodeURIComponent(filterTag)}`;

        fetchEnterprise(url)
            .then(res => { 
                if (res.success) {
                    const unique = [];
                    const emails = new Set();
                    res.participants.forEach(p => {
                        if (!emails.has(p.email)) {
                            emails.add(p.email);
                            unique.push(p);
                        }
                    });
                    setParticipants(unique);
                }
            });
    };

    useEffect(() => {
        loadParticipants();
    }, [admin, filterStatus, filterType, filterDept, filterLoc, filterRole, filterTag]);

    const handleDelete = async (e, id) => {
        e.stopPropagation();
        if (!window.confirm("Are you sure you want to delete this participant and all their results? This cannot be undone.")) return;
        
        const res = await fetchEnterprise(`/participants/${id}?organization_id=${admin.organization_id}`, { method: 'DELETE' });
        if (res.success) {
            setParticipants(prev => prev.filter(p => p.id !== id));
        } else {
            alert('Failed to delete participant: ' + (res.error || 'Unknown error'));
        }
    };

    const clearFilters = () => {
        setFilterStatus('');
        setFilterType('');
        setFilterDept('');
        setFilterLoc('');
        setFilterRole('');
        setFilterTag('');
        setSearchTerm('');
    };

    return (
        <EnterpriseLayout title="Employees & Participants">
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                
                {/* Filters Bar */}
                <div className="glass-card-light" style={{ padding: '20px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
                        <span style={{ color: 'white', fontWeight: '600', fontSize: '0.95rem' }}>Filter Participants</span>
                        <button onClick={clearFilters} style={{ background: 'transparent', border: 'none', color: '#EC4899', cursor: 'pointer', fontSize: '0.85rem' }}>
                            Clear Filters
                        </button>
                    </div>
                    
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '15px' }}>
                        <input type="text" placeholder="Search name/email/role..." value={searchTerm} onChange={e => setSearchTerm(e.target.value)} style={{ padding: '8px 10px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px', fontSize: '0.85rem' }} />
                        <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ padding: '8px 10px', background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.08)', color: 'white', borderRadius: '6px', fontSize: '0.85rem' }}>
                            <option value="">All Statuses</option>
                            <option value="pending">Pending</option>
                            <option value="started">Started</option>
                            <option value="completed">Completed</option>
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
                                <th style={{ padding: '15px' }}>Participant</th>
                                <th style={{ padding: '15px' }}>Details</th>
                                <th style={{ padding: '15px' }}>Tags</th>
                                <th style={{ padding: '15px' }}>Status</th>
                                <th style={{ padding: '15px' }}>Brain Dominance</th>
                                <th style={{ padding: '15px', textAlign: 'right' }}>Actions</th>
                            </tr>
                        </thead>
                        <tbody>
                            {(() => {
                                const term = searchTerm.toLowerCase();
                                const filtered = participants.filter(p => {
                                    return (
                                        (p.name || '').toLowerCase().includes(term) ||
                                        (p.email || '').toLowerCase().includes(term) ||
                                        (p.role_title || '').toLowerCase().includes(term)
                                    );
                                });

                                if (filtered.length === 0) {
                                    return (
                                        <tr>
                                            <td colSpan="6" style={{ padding: '30px', textAlign: 'center', color: 'var(--white-semi)' }}>No matching participants found.</td>
                                        </tr>
                                    );
                                }

                                return filtered.map(p => {
                                    const session = p.enterprise_assessment_sessions?.[0];
                                return (
                                    <tr 
                                        key={p.id} 
                                        onClick={() => navigate(`/admin/employees/${p.id}`)} 
                                        style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', transition: 'background 0.2s', cursor: 'pointer', fontSize: '0.9rem' }} 
                                        onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'} 
                                        onMouseOut={e => e.currentTarget.style.background = 'transparent'}
                                    >
                                        <td style={{ padding: '15px' }}>
                                            <div style={{ color: 'white', fontWeight: 'bold' }}>{p.name || 'Anonymous'}</div>
                                            <div style={{ color: 'var(--white-semi)', fontSize: '0.8rem' }}>{p.email}</div>
                                        </td>
                                        <td style={{ padding: '15px' }}>
                                            <div style={{ textTransform: 'capitalize', color: '#EC4899', fontSize: '0.8rem', fontWeight: 'bold' }}>{p.participant_type}</div>
                                            <div style={{ color: 'var(--white-semi)', fontSize: '0.8rem' }}>
                                                {p.role_title && <span>{p.role_title}</span>}
                                                {p.department && <span> • {p.department}</span>}
                                                {p.location && <span> ({p.location})</span>}
                                            </div>
                                        </td>
                                        <td style={{ padding: '15px' }}>
                                            <div style={{ display: 'flex', gap: '5px', flexWrap: 'wrap' }}>
                                                {p.tags && p.tags.map((t, idx) => (
                                                    <span key={idx} style={{ background: 'rgba(168, 85, 247, 0.15)', color: '#A855F7', padding: '2px 6px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: '500' }}>
                                                        {t}
                                                    </span>
                                                ))}
                                            </div>
                                        </td>
                                        <td style={{ padding: '15px' }}>
                                            <span style={{ 
                                                background: p.status === 'completed' ? 'rgba(16, 185, 129, 0.15)' : 
                                                            (p.status === 'started' ? 'rgba(245, 158, 11, 0.15)' : 'rgba(168, 85, 247, 0.15)'),
                                                color: p.status === 'completed' ? '#10B981' : 
                                                       (p.status === 'started' ? '#F59E0B' : '#A855F7'),
                                                padding: '4px 10px',
                                                borderRadius: '12px',
                                                fontWeight: 'bold',
                                                textTransform: 'capitalize',
                                                fontSize: '0.75rem'
                                            }}>
                                                {p.status}
                                            </span>
                                        </td>
                                        <td style={{ padding: '15px' }}>
                                            {session?.archetype ? (
                                                <span style={{ 
                                                    background: 'linear-gradient(135deg, var(--accent-blue), var(--primary-purple))',
                                                    WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                                                    fontWeight: 'bold'
                                                }}>
                                                    {session.archetype}
                                                </span>
                                            ) : (
                                                <span style={{ color: 'var(--white-semi)', fontStyle: 'italic' }}>Pending</span>
                                            )}
                                        </td>
                                        <td style={{ padding: '15px', textAlign: 'right' }}>
                                            <button 
                                                onClick={(e) => handleDelete(e, p.id)}
                                                style={{
                                                    background: 'rgba(239, 68, 68, 0.1)',
                                                    color: '#EF4444',
                                                    border: '1px solid rgba(239, 68, 68, 0.2)',
                                                    padding: '6px 12px',
                                                    borderRadius: '6px',
                                                    cursor: 'pointer',
                                                    transition: 'all 0.2s',
                                                    fontSize: '0.8rem'
                                                }}
                                                onMouseOver={e => { e.target.style.background = 'rgba(239, 68, 68, 0.2)'; e.target.style.borderColor = 'rgba(239, 68, 68, 0.4)'; }}
                                                onMouseOut={e => { e.target.style.background = 'rgba(239, 68, 68, 0.1)'; e.target.style.borderColor = 'rgba(239, 68, 68, 0.2)'; }}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </tr>
                                );
                            });
                        })()}
                        </tbody>
                    </table>
                </div>
            </div>
        </EnterpriseLayout>
    );
};

