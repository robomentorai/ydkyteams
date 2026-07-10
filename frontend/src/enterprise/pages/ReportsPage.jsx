import React, { useState, useEffect } from 'react';
import { EnterpriseLayout } from '../components/EnterpriseLayout';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';
import { useAdmin } from '../hooks/AdminContext';

export const ReportsPage = () => {
    const { admin } = useAdmin();
    const [roles, setRoles] = useState([]);
    const [selectedRoleId, setSelectedRoleId] = useState('');
    const [participants, setParticipants] = useState([]);
    const [roleFits, setRoleFits] = useState({}); // roleId -> { participantId -> fitData }
    const [loadingRoles, setLoadingRoles] = useState(true);
    const [loadingParts, setLoadingParts] = useState(true);
    const [evaluatingId, setEvaluatingId] = useState(''); // ID of participant currently being evaluated
    const [selectedReport, setSelectedReport] = useState(null); // Report for modal view

    // Create role form state
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newRoleTitle, setNewRoleTitle] = useState('');
    const [newRoleDesc, setNewRoleDesc] = useState('');
    const [newRoleReqs, setNewRoleReqs] = useState('');

    const loadRoles = async () => {
        if (!admin?.organization_id) return;
        setLoadingRoles(true);
        try {
            const res = await fetchEnterprise(`/roles?organization_id=${admin.organization_id}`);
            if (res.success) {
                setRoles(res.roles || []);
                if (res.roles?.length > 0 && !selectedRoleId) {
                    setSelectedRoleId(res.roles[0].id);
                }
            }
        } catch (err) {
            console.error("Error loading roles:", err);
        } finally {
            setLoadingRoles(false);
        }
    };

    const loadParticipants = async () => {
        if (!admin?.organization_id) return;
        setLoadingParts(true);
        try {
            const res = await fetchEnterprise(`/participants?organization_id=${admin.organization_id}`);
            if (res.success) {
                // Filter only completed participants
                const completed = (res.participants || []).filter(p => p.status === 'completed');
                setParticipants(completed);
            }
        } catch (err) {
            console.error("Error loading participants:", err);
        } finally {
            setLoadingParts(false);
        }
    };

    const loadFitsForRole = async (roleId) => {
        if (!admin?.organization_id || !roleId) return;
        try {
            const res = await fetchEnterprise(`/roles/fits?organization_id=${admin.organization_id}&role_id=${roleId}`);
            if (res.success) {
                const fitMap = {};
                (res.reports || []).forEach(f => {
                    fitMap[f.participant_id] = f;
                });
                setRoleFits(prev => ({
                    ...prev,
                    [roleId]: fitMap
                }));
            }
        } catch (err) {
            console.error("Error loading fits:", err);
        }
    };

    useEffect(() => {
        loadRoles();
        loadParticipants();
    }, [admin]);

    useEffect(() => {
        if (selectedRoleId) {
            loadFitsForRole(selectedRoleId);
        }
    }, [selectedRoleId]);

    const handleCreateRole = async (e) => {
        e.preventDefault();
        if (!newRoleTitle.trim()) return;

        try {
            const res = await fetchEnterprise(`/roles`, {
                method: 'POST',
                body: JSON.stringify({
                    organization_id: admin.organization_id,
                    title: newRoleTitle,
                    description: newRoleDesc,
                    requirements: newRoleReqs
                })
            });
            if (res.success) {
                setShowCreateModal(false);
                setNewRoleTitle('');
                setNewRoleDesc('');
                setNewRoleReqs('');
                loadRoles();
            } else {
                alert(res.error || 'Failed to create role');
            }
        } catch (err) {
            alert('Error creating role: ' + err.message);
        }
    };

    const handleDeleteRole = async (roleId, title) => {
        if (!window.confirm(`Are you sure you want to delete the role "${title}"?`)) return;
        try {
            const res = await fetchEnterprise(`/roles/${roleId}?organization_id=${admin.organization_id}`, {
                method: 'DELETE'
            });
            if (res.success) {
                if (selectedRoleId === roleId) {
                    setSelectedRoleId('');
                }
                loadRoles();
            } else {
                alert(res.error || 'Failed to delete role');
            }
        } catch (err) {
            alert('Error: ' + err.message);
        }
    };

    const handleRunFitAnalysis = async (participantId) => {
        if (!selectedRoleId || !admin?.organization_id) return;
        setEvaluatingId(participantId);
        try {
            const res = await fetchEnterprise(`/roles/analyze-fit`, {
                method: 'POST',
                body: JSON.stringify({
                    organization_id: admin.organization_id,
                    role_id: selectedRoleId,
                    participant_id: participantId
                })
            });
            if (res.success) {
                await loadFitsForRole(selectedRoleId);
            } else {
                alert(res.error || 'Failed to evaluate fit');
            }
        } catch (err) {
            alert('Error running analysis: ' + err.message);
        } finally {
            setEvaluatingId('');
        }
    };

    const currentRole = roles.find(r => r.id === selectedRoleId);
    const currentFits = roleFits[selectedRoleId] || {};

    // Sort participants by fit score (highest first), placing unevaluated participants at the bottom
    const sortedParticipants = [...participants].sort((a, b) => {
        const scoreA = currentFits[a.id]?.fit_score ?? -1;
        const scoreB = currentFits[b.id]?.fit_score ?? -1;
        return scoreB - scoreA;
    });

    const getScoreColor = (score) => {
        if (score >= 80) return '#10B981'; // Green
        if (score >= 60) return '#F59E0B'; // Amber
        return '#EF4444'; // Red
    };

    return (
        <EnterpriseLayout title="Role Suitability & Alignment">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <p style={{ color: 'var(--white-semi)', margin: 0 }}>
                    Create custom team roles, match employees or candidates, and check AI alignment analysis.
                </p>
                <button
                    onClick={() => setShowCreateModal(true)}
                    style={{
                        background: 'var(--primary-purple)',
                        color: 'white',
                        border: 'none',
                        padding: '8px 16px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: 'bold',
                        fontSize: '0.9rem',
                        boxShadow: '0 4px 12px rgba(168, 85, 247, 0.3)'
                    }}
                >
                    + Add Custom Role
                </button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: '30px', alignItems: 'start' }}>
                
                {/* Left Sidebar: Role list */}
                <div className="glass-card" style={{ padding: '20px' }}>
                    <h3 style={{ margin: '0 0 15px 0', fontSize: '1.05rem', color: 'white' }}>Custom Roles</h3>
                    {loadingRoles ? (
                        <p style={{ color: 'var(--white-semi)', fontSize: '0.85rem' }}>Loading roles...</p>
                    ) : roles.length === 0 ? (
                        <p style={{ color: 'var(--white-semi)', fontSize: '0.85rem' }}>No custom roles created yet.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                            {roles.map(r => (
                                <div 
                                    key={r.id}
                                    onClick={() => setSelectedRoleId(r.id)}
                                    style={{
                                        padding: '12px',
                                        borderRadius: '8px',
                                        cursor: 'pointer',
                                        background: selectedRoleId === r.id ? 'rgba(168, 85, 247, 0.15)' : 'rgba(255,255,255,0.02)',
                                        border: selectedRoleId === r.id ? '1px solid var(--primary-purple)' : '1px solid rgba(255,255,255,0.05)',
                                        transition: 'all 0.2s',
                                        display: 'flex',
                                        justifyContent: 'space-between',
                                        alignItems: 'center'
                                    }}
                                >
                                    <div style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                        <div style={{ color: 'white', fontWeight: 'bold', fontSize: '0.9rem' }}>{r.title}</div>
                                    </div>
                                    <button 
                                        onClick={(e) => { e.stopPropagation(); handleDeleteRole(r.id, r.title); }}
                                        style={{ background: 'transparent', border: 'none', color: '#EF4444', cursor: 'pointer', fontSize: '1.1rem', padding: '0 5px' }}
                                        title="Delete Role"
                                    >
                                        &times;
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Right Area: Role-fit Analysis table */}
                <div className="glass-card" style={{ padding: '25px' }}>
                    {currentRole ? (
                        <div>
                            <div style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '20px' }}>
                                <h2 style={{ color: 'white', margin: '0 0 8px 0', fontSize: '1.4rem' }}>{currentRole.title}</h2>
                                <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem', margin: '0 0 10px 0', lineHeight: '1.5' }}>
                                    {currentRole.description || 'No description provided.'}
                                </p>
                                {currentRole.requirements && (
                                    <div style={{ background: 'rgba(255,255,255,0.02)', padding: '10px 15px', borderRadius: '6px', border: '1px solid rgba(255,255,255,0.05)' }}>
                                        <span style={{ fontSize: '0.8rem', color: 'var(--primary-purple)', fontWeight: 'bold', textTransform: 'uppercase' }}>Key Requirements</span>
                                        <p style={{ color: 'var(--white-semi)', fontSize: '0.85rem', margin: '4px 0 0 0' }}>{currentRole.requirements}</p>
                                    </div>
                                )}
                            </div>

                            <h3 style={{ color: 'white', fontSize: '1.1rem', margin: '0 0 15px 0' }}>AI Suitability Rankings</h3>
                            
                            {loadingParts ? (
                                <p style={{ color: 'var(--white-semi)' }}>Loading candidates...</p>
                            ) : sortedParticipants.length === 0 ? (
                                <p style={{ color: 'var(--white-semi)' }}>No completed participants available in organization to evaluate.</p>
                            ) : (
                                <div style={{ overflowX: 'auto' }}>
                                    <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                        <thead>
                                            <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'var(--white-semi)', fontSize: '0.85rem' }}>
                                                <th style={{ padding: '12px' }}>Member</th>
                                                <th style={{ padding: '12px' }}>Archetype</th>
                                                <th style={{ padding: '12px' }}>Suitability Fit Score</th>
                                                <th style={{ padding: '12px', textAlign: 'right' }}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {sortedParticipants.map(p => {
                                                const fit = currentFits[p.id];
                                                const session = p.enterprise_assessment_sessions?.[0];
                                                const hasFit = !!fit;
                                                
                                                return (
                                                    <tr key={p.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', fontSize: '0.9rem' }}>
                                                        <td style={{ padding: '12px' }}>
                                                            <div style={{ color: 'white', fontWeight: 'bold' }}>{p.name}</div>
                                                            <div style={{ color: 'var(--white-semi)', fontSize: '0.75rem' }}>{p.role_title || 'No Title'} • {p.department || 'No Dept'}</div>
                                                        </td>
                                                        <td style={{ padding: '12px' }}>
                                                            <span style={{ color: 'var(--accent-blue)', fontWeight: 'bold' }}>{session?.archetype || 'Completed'}</span>
                                                        </td>
                                                        <td style={{ padding: '12px' }}>
                                                            {hasFit ? (
                                                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                                                                    <div style={{ width: '100px', height: '6px', background: 'rgba(255,255,255,0.1)', borderRadius: '3px', overflow: 'hidden' }}>
                                                                        <div style={{ width: `${fit.fit_score}%`, height: '100%', background: getScoreColor(fit.fit_score) }}></div>
                                                                    </div>
                                                                    <span style={{ color: getScoreColor(fit.fit_score), fontWeight: 'bold' }}>{fit.fit_score}%</span>
                                                                </div>
                                                            ) : (
                                                                <span style={{ color: 'var(--white-semi)', fontStyle: 'italic', fontSize: '0.8rem' }}>Not evaluated yet</span>
                                                            )}
                                                        </td>
                                                        <td style={{ padding: '12px', textAlign: 'right' }}>
                                                            {hasFit ? (
                                                                <button
                                                                    onClick={() => setSelectedReport({ participant: p, report: fit.report_json })}
                                                                    style={{ background: 'rgba(59, 130, 246, 0.15)', border: '1px solid var(--accent-blue)', color: 'white', padding: '5px 12px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}
                                                                >
                                                                    View Details
                                                                </button>
                                                            ) : (
                                                                <button
                                                                    disabled={evaluatingId === p.id}
                                                                    onClick={() => handleRunFitAnalysis(p.id)}
                                                                    style={{ 
                                                                        background: 'transparent', 
                                                                        border: '1px solid var(--primary-purple)', 
                                                                        color: 'var(--primary-purple)', 
                                                                        padding: '5px 12px', 
                                                                        borderRadius: '4px', 
                                                                        cursor: 'pointer', 
                                                                        fontSize: '0.8rem' 
                                                                    }}
                                                                >
                                                                    {evaluatingId === p.id ? 'Analyzing...' : 'Evaluate Fit'}
                                                                </button>
                                                            )}
                                                        </td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    ) : (
                        <div style={{ textAlign: 'center', padding: '50px 20px', color: 'var(--white-semi)' }}>
                            <p style={{ fontSize: '1.2rem', marginBottom: '15px' }}>No Role Selected</p>
                            <p style={{ fontSize: '0.9rem' }}>Select a role from the left list or create a new custom role to start matching candidates.</p>
                        </div>
                    )}
                </div>

            </div>

            {/* Modal for Creating Role */}
            {showCreateModal && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div className="glass-card" style={{ width: '100%', maxWidth: '500px', padding: '25px', border: '1px solid rgba(255,255,255,0.15)' }}>
                        <h3 style={{ color: 'white', margin: '0 0 20px 0' }}>Add Custom Role</h3>
                        <form onSubmit={handleCreateRole} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            <div>
                                <label style={{ display: 'block', color: 'var(--white-semi)', fontSize: '0.8rem', marginBottom: '5px' }}>Role Title</label>
                                <input 
                                    type="text" 
                                    required 
                                    placeholder="e.g. Cashier, Customer Support, Lead Developer" 
                                    value={newRoleTitle} 
                                    onChange={e => setNewRoleTitle(e.target.value)} 
                                    style={{ width: '100%', padding: '10px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', borderRadius: '6px' }}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', color: 'var(--white-semi)', fontSize: '0.8rem', marginBottom: '5px' }}>Description / Responsibilities</label>
                                <textarea 
                                    rows="3" 
                                    placeholder="Describe the duties, role context, and daily tasks..." 
                                    value={newRoleDesc} 
                                    onChange={e => setNewRoleDesc(e.target.value)} 
                                    style={{ width: '100%', padding: '10px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', borderRadius: '6px', resize: 'vertical' }}
                                />
                            </div>
                            <div>
                                <label style={{ display: 'block', color: 'var(--white-semi)', fontSize: '0.8rem', marginBottom: '5px' }}>Key Cognitive Requirements</label>
                                <input 
                                    type="text" 
                                    placeholder="e.g. High detail focus, empathy, analytical dominance" 
                                    value={newRoleReqs} 
                                    onChange={e => setNewRoleReqs(e.target.value)} 
                                    style={{ width: '100%', padding: '10px', background: 'rgba(0,0,0,0.3)', border: '1px solid rgba(255,255,255,0.1)', color: 'white', borderRadius: '6px' }}
                                />
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '10px' }}>
                                <button type="button" onClick={() => setShowCreateModal(false)} style={{ background: 'rgba(255,255,255,0.05)', color: 'white', border: '1px solid rgba(255,255,255,0.1)', padding: '8px 15px', borderRadius: '4px', cursor: 'pointer' }}>Cancel</button>
                                <button type="submit" style={{ background: 'var(--primary-purple)', color: 'white', border: 'none', padding: '8px 15px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}>Create Role</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Modal for viewing detailed Fit report */}
            {selectedReport && (
                <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '20px' }}>
                    <div className="glass-card" style={{ width: '100%', maxWidth: '650px', padding: '30px', border: '1px solid rgba(255,255,255,0.15)', maxHeight: '90vh', overflowY: 'auto' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '20px' }}>
                            <div>
                                <h3 style={{ color: 'white', margin: 0, fontSize: '1.25rem' }}>Role Alignment Evaluation</h3>
                                <span style={{ color: 'var(--white-semi)', fontSize: '0.8rem' }}>Candidate: {selectedReport.participant.name}</span>
                            </div>
                            <button 
                                onClick={() => setSelectedReport(null)}
                                style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '1.5rem', cursor: 'pointer', padding: '0 10px' }}
                            >
                                &times;
                            </button>
                        </div>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', background: 'rgba(255,255,255,0.02)', padding: '15px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', marginBottom: '20px' }}>
                            <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: getScoreColor(selectedReport.report.fit_score) }}>
                                {selectedReport.report.fit_score}%
                            </div>
                            <div>
                                <span style={{ color: 'var(--white-semi)', fontSize: '0.8rem', textTransform: 'uppercase', fontWeight: 'bold' }}>AI Fit Rating</span>
                                <p style={{ color: 'white', fontSize: '0.9rem', margin: '2px 0 0 0', lineHeight: '1.4' }}>{selectedReport.report.summary}</p>
                            </div>
                        </div>

                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                            <div>
                                <h4 style={{ color: '#10B981', margin: '0 0 10px 0', fontSize: '0.9rem', textTransform: 'uppercase' }}>✅ Strengths / Alignment</h4>
                                <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--white-semi)', fontSize: '0.85rem', lineHeight: '1.5' }}>
                                    {selectedReport.report.strengths?.map((s, idx) => <li key={idx} style={{ marginBottom: '5px' }}>{s}</li>)}
                                </ul>
                            </div>
                            <div>
                                <h4 style={{ color: '#EF4444', margin: '0 0 10px 0', fontSize: '0.9rem', textTransform: 'uppercase' }}>⚠️ Gaps & Mismatches</h4>
                                <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--white-semi)', fontSize: '0.85rem', lineHeight: '1.5' }}>
                                    {selectedReport.report.challenges?.map((c, idx) => <li key={idx} style={{ marginBottom: '5px' }}>{c}</li>)}
                                </ul>
                            </div>
                        </div>

                        <div style={{ borderTop: '1px solid rgba(255,255,255,0.1)', paddingTop: '20px' }}>
                            <h4 style={{ color: 'var(--primary-purple)', margin: '0 0 10px 0', fontSize: '0.9rem', textTransform: 'uppercase' }}>💡 Manager Coaching tips</h4>
                            <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--white-semi)', fontSize: '0.85rem', lineHeight: '1.6' }}>
                                {selectedReport.report.coaching_tips?.map((t, idx) => <li key={idx} style={{ marginBottom: '5px' }}>{t}</li>)}
                            </ul>
                        </div>
                    </div>
                </div>
            )}
        </EnterpriseLayout>
    );
};
