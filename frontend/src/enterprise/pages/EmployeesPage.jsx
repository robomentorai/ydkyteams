import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { EnterpriseLayout } from '../components/EnterpriseLayout';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';
import { useAdmin } from '../hooks/AdminContext';

export const EmployeesPage = () => {
    const [participants, setParticipants] = useState([]);
    const { admin } = useAdmin();
    const navigate = useNavigate();

    useEffect(() => {
        if (!admin?.organization_id) return;
        fetchEnterprise(`/participants?organization_id=${admin.organization_id}`)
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
    }, [admin]);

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

    return (
        <EnterpriseLayout title="Employees & Participants">
            <div className="glass-card" style={{ padding: '20px', overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                    <thead>
                        <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--white-semi)', fontSize: '0.9rem' }}>
                            <th style={{ padding: '15px' }}>Email</th>
                            <th style={{ padding: '15px' }}>Type</th>
                            <th style={{ padding: '15px' }}>Status</th>
                            <th style={{ padding: '15px' }}>Brain Dominance</th>
                            <th style={{ padding: '15px', textAlign: 'right' }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {participants.length === 0 ? (
                            <tr>
                                <td colSpan="5" style={{ padding: '30px', textAlign: 'center', color: 'var(--white-semi)' }}>No participants found.</td>
                            </tr>
                        ) : participants.map(p => {
                            const session = p.enterprise_assessment_sessions?.[0];
                            return (
                                <tr key={p.id} onClick={() => navigate(`/admin/employees/${p.id}`)} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', transition: 'background 0.2s', cursor: 'pointer' }} onMouseOver={e => e.currentTarget.style.background = 'rgba(255,255,255,0.02)'} onMouseOut={e => e.currentTarget.style.background = 'transparent'}>
                                    <td style={{ padding: '15px' }}>{p.email}</td>
                                    <td style={{ padding: '15px' }}>
                                        <span style={{ 
                                            background: 'rgba(255,255,255,0.1)', padding: '4px 10px', 
                                            borderRadius: '20px', fontSize: '0.8rem', textTransform: 'capitalize' 
                                        }}>
                                            {p.participant_type}
                                        </span>
                                    </td>
                                    <td style={{ padding: '15px' }}>
                                        <span style={{ 
                                            color: p.status === 'completed' ? '#10B981' : (p.status === 'started' ? '#F59E0B' : '#A855F7'),
                                            fontWeight: 'bold', textTransform: 'capitalize', fontSize: '0.9rem'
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
                                                fontSize: '0.85rem'
                                            }}
                                            onMouseOver={e => { e.target.style.background = 'rgba(239, 68, 68, 0.2)'; e.target.style.borderColor = 'rgba(239, 68, 68, 0.4)'; }}
                                            onMouseOut={e => { e.target.style.background = 'rgba(239, 68, 68, 0.1)'; e.target.style.borderColor = 'rgba(239, 68, 68, 0.2)'; }}
                                        >
                                            Delete
                                        </button>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </EnterpriseLayout>
    );
};
