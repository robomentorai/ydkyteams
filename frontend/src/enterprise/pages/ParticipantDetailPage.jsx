import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import { EnterpriseLayout } from '../components/EnterpriseLayout';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';
import { useAdmin } from '../hooks/AdminContext';
import CharacterCard from '../../CardFiles/CharacterCard';
import PersonalityCard from '../../CardFiles/PersonalityCard';
import GrowthCard from '../../CardFiles/GrowthCard';

export const ParticipantDetailPage = () => {
    const { id } = useParams();
    const [participant, setParticipant] = useState(null);
    const { admin } = useAdmin();
    const [isEditing, setIsEditing] = useState(false);
    const [editForm, setEditForm] = useState({
        name: '',
        participant_type: '',
        department: '',
        role_title: ''
    });

    const [completedParticipants, setCompletedParticipants] = useState([]);
    const [selectedCompareId, setSelectedCompareId] = useState('');
    const [synergyTheme, setSynergyTheme] = useState('workplace');
    const [synergyReport, setSynergyReport] = useState(null);
    const [isAnalyzing, setIsAnalyzing] = useState(false);
    const [analError, setAnalError] = useState('');

    // Role fit state
    const [roles, setRoles] = useState([]);
    const [selectedRoleId, setSelectedRoleId] = useState('');
    const [roleFitReport, setRoleFitReport] = useState(null);
    const [isAnalyzingFit, setIsAnalyzingFit] = useState(false);
    const [fitError, setFitError] = useState('');

    const loadParticipant = () => {
        if (!admin?.organization_id) return;
        fetchEnterprise(`/participants/${id}?organization_id=${admin.organization_id}`)
            .then(res => { 
                if (res.success) {
                    setParticipant(res.participant);
                    setEditForm({
                        name: res.participant.name || '',
                        participant_type: res.participant.participant_type || 'candidate',
                        department: res.participant.department || '',
                        role_title: res.participant.role_title || ''
                    });
                }
            });
    };

    useEffect(() => {
        loadParticipant();
        if (admin?.organization_id) {
            fetchEnterprise(`/participants?organization_id=${admin.organization_id}&status=completed`)
                .then(res => {
                    if (res && res.success) {
                        const others = (res.participants || []).filter(p => p.id !== id && p.status === 'completed');
                        setCompletedParticipants(others);
                    }
                })
                .catch(err => console.error("Error loading others:", err));

            // Load roles
            fetchEnterprise(`/roles?organization_id=${admin.organization_id}`)
                .then(res => {
                    if (res && res.success) {
                        setRoles(res.roles || []);
                    }
                })
                .catch(err => console.error("Error loading roles:", err));
        }
        setSynergyReport(null);
        setSelectedCompareId('');
        setRoleFitReport(null);
        setSelectedRoleId('');
    }, [id, admin]);

    const handleAnalyzeSynergy = async () => {
        if (!selectedCompareId) return;
        setIsAnalyzing(true);
        setAnalError('');
        setSynergyReport(null);
        
        try {
            const res = await fetchEnterprise(`/compatibility/analyze`, {
                method: 'POST',
                body: JSON.stringify({
                    organization_id: admin.organization_id,
                    participant1_id: id,
                    participant2_id: selectedCompareId,
                    theme: synergyTheme
                })
            });
            if (res.success) {
                setSynergyReport(res.report);
            } else {
                setAnalError(res.error || 'Failed to generate synergy analysis');
            }
        } catch (err) {
            setAnalError(err.message || 'An error occurred');
        } finally {
            setIsAnalyzing(false);
        }
    };

    const handleAnalyzeFit = async () => {
        if (!selectedRoleId || !admin?.organization_id || !id) return;
        setIsAnalyzingFit(true);
        setFitError('');
        setRoleFitReport(null);
        try {
            const res = await fetchEnterprise(`/roles/analyze-fit`, {
                method: 'POST',
                body: JSON.stringify({
                    organization_id: admin.organization_id,
                    role_id: selectedRoleId,
                    participant_id: id
                })
            });
            if (res.success) {
                setRoleFitReport(res.report_json);
            } else {
                setFitError(res.error || 'Failed to analyze role fit');
            }
        } catch (err) {
            setFitError(err.message || 'An error occurred');
        } finally {
            setIsAnalyzingFit(false);
        }
    };

    const handleSave = async () => {
        if (!admin?.organization_id) return;
        const res = await fetchEnterprise(`/participants/${id}?organization_id=${admin.organization_id}`, {
            method: 'PATCH',
            body: JSON.stringify(editForm)
        });
        if (res.success) {
            setIsEditing(false);
            loadParticipant();
        } else {
            alert('Failed to save changes: ' + (res.error || 'Unknown error'));
        }
    };

    if (!participant) return <EnterpriseLayout title="Loading..."><p>Loading...</p></EnterpriseLayout>;

    const session = participant.enterprise_assessment_sessions?.[0];
    const cards = participant.enterprise_character_cards?.[0];

    return (
        <EnterpriseLayout title={`Participant: ${participant.name || participant.email}`}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '30px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    <div className="glass-card-light" style={{ padding: '25px', position: 'relative' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '15px' }}>
                            <h3 style={{ color: 'var(--primary-purple)', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '1rem', margin: 0 }}>Details</h3>
                            {!isEditing ? (
                                <button 
                                    onClick={() => setIsEditing(true)}
                                    style={{ background: 'transparent', border: '1px solid var(--primary-purple)', color: 'var(--primary-purple)', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}
                                >
                                    Edit
                                </button>
                            ) : (
                                <div style={{ display: 'flex', gap: '8px' }}>
                                    <button 
                                        onClick={handleSave}
                                        style={{ background: 'var(--primary-purple)', border: 'none', color: 'white', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem', fontWeight: 'bold' }}
                                    >
                                        Save
                                    </button>
                                    <button 
                                        onClick={() => setIsEditing(false)}
                                        style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: 'var(--white-semi)', padding: '4px 10px', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}
                                    >
                                        Cancel
                                    </button>
                                </div>
                            )}
                        </div>
                        
                        {!isEditing ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', color: 'var(--white-semi)' }}>
                                <p><strong style={{color: 'white'}}>Name:</strong> {participant.name || 'N/A'}</p>
                                <p><strong style={{color: 'white'}}>Email:</strong> {participant.email}</p>
                                <p><strong style={{color: 'white'}}>Type:</strong> <span style={{ textTransform: 'capitalize' }}>{participant.participant_type}</span></p>
                                <p><strong style={{color: 'white'}}>Status:</strong> <span style={{ textTransform: 'capitalize', color: participant.status === 'completed' ? '#10B981' : (participant.status === 'started' ? '#F59E0B' : '#A855F7') }}>{participant.status}</span></p>
                                <p><strong style={{color: 'white'}}>Department:</strong> {participant.department || 'N/A'}</p>
                                <p><strong style={{color: 'white'}}>Role:</strong> {participant.role_title || 'N/A'}</p>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', color: 'var(--white)' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    <label style={{ fontSize: '0.8rem', color: 'var(--white-semi)' }}>Name</label>
                                    <input 
                                        type="text" 
                                        value={editForm.name} 
                                        onChange={e => setEditForm({ ...editForm, name: e.target.value })}
                                        style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', padding: '8px', color: 'white', outline: 'none' }}
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    <label style={{ fontSize: '0.8rem', color: 'var(--white-semi)' }}>Type</label>
                                    <select 
                                        value={editForm.participant_type} 
                                        onChange={e => setEditForm({ ...editForm, participant_type: e.target.value })}
                                        style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', padding: '8px', color: 'white', outline: 'none' }}
                                    >
                                        <option value="candidate">Candidate</option>
                                        <option value="employee">Employee</option>
                                    </select>
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    <label style={{ fontSize: '0.8rem', color: 'var(--white-semi)' }}>Department</label>
                                    <input 
                                        type="text" 
                                        value={editForm.department} 
                                        onChange={e => setEditForm({ ...editForm, department: e.target.value })}
                                        style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', padding: '8px', color: 'white', outline: 'none' }}
                                    />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    <label style={{ fontSize: '0.8rem', color: 'var(--white-semi)' }}>Role Title</label>
                                    <input 
                                        type="text" 
                                        value={editForm.role_title} 
                                        onChange={e => setEditForm({ ...editForm, role_title: e.target.value })}
                                        style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', padding: '8px', color: 'white', outline: 'none' }}
                                    />
                                </div>
                            </div>
                        )}
                    </div>
                    
                    <div className="glass-card-light" style={{ padding: '25px' }}>
                        <h3 style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '15px', color: 'var(--accent-blue)', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '1rem' }}>Brain Dominance</h3>
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', color: 'var(--white-semi)' }}>
                            <p><strong style={{color: 'white'}}>Archetype:</strong> {session?.archetype ? <span style={{ color: 'var(--primary-purple)', fontWeight: 'bold' }}>{session.archetype}</span> : 'N/A'}</p>
                            <p><strong style={{color: 'white'}}>Logic (Left):</strong> {session?.left_brain_score || 0}%</p>
                            <p><strong style={{color: 'white'}}>Creativity (Right):</strong> {session?.right_brain_score || 0}%</p>
                        </div>
                    </div>

                    <div className="glass-card-light" style={{ padding: '25px', marginTop: '20px' }}>
                        <h3 style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '15px', color: 'var(--primary-purple)', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '1rem' }}>Synergy Analysis</h3>
                        
                        {participant.status !== 'completed' ? (
                            <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem' }}>This participant must complete their assessment to enable synergy check.</p>
                        ) : completedParticipants.length === 0 ? (
                            <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem' }}>No other completed participants available in this organization to run a comparison.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    <label style={{ fontSize: '0.8rem', color: 'var(--white-semi)' }}>Compare with:</label>
                                    <select 
                                        value={selectedCompareId} 
                                        onChange={e => {
                                            setSelectedCompareId(e.target.value);
                                            setSynergyReport(null);
                                            setAnalError('');
                                        }}
                                        style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', padding: '8px', color: 'white', outline: 'none' }}
                                    >
                                        <option value="">-- Select Member --</option>
                                        {completedParticipants.map(p => (
                                            <option key={p.id} value={p.id}>{p.name} ({p.role_title || 'No Role'})</option>
                                        ))}
                                    </select>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    <label style={{ fontSize: '0.8rem', color: 'var(--white-semi)' }}>Theme/Focus:</label>
                                    <select 
                                        value={synergyTheme} 
                                        onChange={e => setSynergyTheme(e.target.value)}
                                        style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', padding: '8px', color: 'white', outline: 'none' }}
                                    >
                                        <option value="workplace">Workplace Collaboration</option>
                                        <option value="communication">Communication Styles</option>
                                        <option value="leadership">Leadership & Support</option>
                                    </select>
                                </div>

                                <button
                                    onClick={handleAnalyzeSynergy}
                                    disabled={!selectedCompareId || isAnalyzing}
                                    style={{
                                        background: (!selectedCompareId || isAnalyzing) ? 'rgba(255,255,255,0.1)' : 'var(--primary-purple)',
                                        color: (!selectedCompareId || isAnalyzing) ? 'var(--white-semi)' : 'white',
                                        border: 'none',
                                        padding: '10px',
                                        borderRadius: '4px',
                                        cursor: selectedCompareId && !isAnalyzing ? 'pointer' : 'not-allowed',
                                        fontWeight: 'bold',
                                        textAlign: 'center',
                                        marginTop: '10px',
                                        transition: 'all 0.3s ease'
                                    }}
                                >
                                    {isAnalyzing ? 'Running AI Comparison...' : 'Run AI Synergy Check'}
                                </button>

                                {analError && (
                                    <p style={{ color: '#EF4444', fontSize: '0.85rem', marginTop: '10px' }}>⚠️ {analError}</p>
                                )}
                            </div>
                        )}
                    </div>

                    <div className="glass-card-light" style={{ padding: '25px', marginTop: '20px' }}>
                        <h3 style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '15px', color: 'var(--accent-blue)', textTransform: 'uppercase', letterSpacing: '1px', fontSize: '1rem' }}>Role Suitability</h3>
                        
                        {participant.status !== 'completed' ? (
                            <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem' }}>This participant must complete their assessment to enable role matching.</p>
                        ) : roles.length === 0 ? (
                            <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem' }}>No custom roles created yet. Create custom roles in the <a href="/admin/reports" style={{ color: 'var(--accent-blue)', textDecoration: 'underline' }}>Role Fit Hub</a>.</p>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: '5px' }}>
                                    <label style={{ fontSize: '0.8rem', color: 'var(--white-semi)' }}>Check fit for:</label>
                                    <select 
                                        value={selectedRoleId} 
                                        onChange={e => {
                                            setSelectedRoleId(e.target.value);
                                            setRoleFitReport(null);
                                            setFitError('');
                                        }}
                                        style={{ background: 'rgba(0,0,0,0.2)', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '4px', padding: '8px', color: 'white', outline: 'none' }}
                                    >
                                        <option value="">-- Select Role --</option>
                                        {roles.map(r => (
                                            <option key={r.id} value={r.id}>{r.title}</option>
                                        ))}
                                    </select>
                                </div>

                                <button
                                    onClick={handleAnalyzeFit}
                                    disabled={!selectedRoleId || isAnalyzingFit}
                                    style={{
                                        background: (!selectedRoleId || isAnalyzingFit) ? 'rgba(255,255,255,0.1)' : 'var(--accent-blue)',
                                        color: (!selectedRoleId || isAnalyzingFit) ? 'var(--white-semi)' : 'white',
                                        border: 'none',
                                        padding: '10px',
                                        borderRadius: '4px',
                                        cursor: selectedRoleId && !isAnalyzingFit ? 'pointer' : 'not-allowed',
                                        fontWeight: 'bold',
                                        textAlign: 'center',
                                        marginTop: '10px',
                                        transition: 'all 0.3s ease'
                                    }}
                                >
                                    {isAnalyzingFit ? 'Running AI Fit Analysis...' : 'Evaluate Role Fit'}
                                </button>

                                {fitError && (
                                    <p style={{ color: '#EF4444', fontSize: '0.85rem', marginTop: '10px' }}>⚠️ {fitError}</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                    {roleFitReport && (
                        <div className="glass-card" style={{ padding: '25px', border: '1px solid rgba(59, 130, 246, 0.4)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '15px' }}>
                                <h3 style={{ color: 'var(--accent-blue)', fontSize: '1.2rem', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <span>🎯</span> Role Fit Diagnostic: {roles.find(r => r.id === selectedRoleId)?.title}
                                </h3>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: '20px', alignItems: 'center' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid rgba(255,255,255,0.1)', paddingRight: '20px' }}>
                                    <div style={{
                                        width: '80px',
                                        height: '80px',
                                        borderRadius: '50%',
                                        border: '4px solid var(--accent-blue)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        boxShadow: '0 0 15px rgba(59, 130, 246, 0.3)'
                                    }}>
                                        <span style={{ fontSize: '1.6rem', fontWeight: 'bold', color: 'white' }}>{roleFitReport.fit_score}%</span>
                                    </div>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--white-semi)', marginTop: '8px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Fit Score</span>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', color: 'var(--white-semi)' }}>
                                    <p style={{ fontSize: '0.95rem', color: 'white', fontStyle: 'italic', margin: 0 }}>"{roleFitReport.summary}"</p>
                                </div>
                            </div>

                            <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                                <div>
                                    <h4 style={{ color: '#10B981', margin: '0 0 5px 0', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <span>✅</span> Key Alignments
                                    </h4>
                                    <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>
                                        {(roleFitReport.strengths || []).map((s, idx) => (
                                            <li key={idx} style={{ marginBottom: '4px' }}>{s}</li>
                                        ))}
                                    </ul>
                                </div>

                                <div>
                                    <h4 style={{ color: '#EF4444', margin: '0 0 5px 0', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <span>⚠️</span> Gaps & Mismatch Warnings
                                    </h4>
                                    <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>
                                        {(roleFitReport.challenges || []).map((c, idx) => (
                                            <li key={idx} style={{ marginBottom: '4px' }}>{c}</li>
                                        ))}
                                    </ul>
                                </div>
                            </div>

                            {roleFitReport.coaching_tips?.length > 0 && (
                                <div style={{ marginTop: '20px', borderTop: '1px solid rgba(255,255,255,0.05)', paddingTop: '15px' }}>
                                    <h4 style={{ color: 'var(--primary-purple)', margin: '0 0 5px 0', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <span>💡</span> Actionable Manager Coaching Tips
                                    </h4>
                                    <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>
                                        {roleFitReport.coaching_tips.map((t, idx) => (
                                            <li key={idx} style={{ marginBottom: '4px' }}>{t}</li>
                                        ))}
                                    </ul>
                                </div>
                            )}
                        </div>
                    )}

                    {synergyReport && (
                        <div className="glass-card" style={{ padding: '25px', border: '1px solid rgba(168, 85, 247, 0.4)' }}>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '15px' }}>
                                <h3 style={{ color: 'var(--primary-purple)', fontSize: '1.2rem', margin: 0, display: 'flex', alignItems: 'center', gap: '10px' }}>
                                    <span>✨</span> Synergy Analysis Report
                                </h3>
                                <span style={{ fontSize: '0.8rem', color: 'var(--white-semi)', textTransform: 'capitalize', background: 'rgba(255,255,255,0.1)', padding: '2px 8px', borderRadius: '12px' }}>
                                    {synergyTheme} focus
                                </span>
                            </div>

                            <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: '20px', alignItems: 'center' }}>
                                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', borderRight: '1px solid rgba(255,255,255,0.1)', paddingRight: '20px' }}>
                                    <div style={{
                                        width: '80px',
                                        height: '80px',
                                        borderRadius: '50%',
                                        border: '4px solid var(--primary-purple)',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        boxShadow: '0 0 15px rgba(168, 85, 247, 0.3)'
                                    }}>
                                        <span style={{ fontSize: '1.6rem', fontWeight: 'bold', color: 'white' }}>{synergyReport.compatibility_score}%</span>
                                    </div>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--white-semi)', marginTop: '8px', fontWeight: 'bold', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Compatibility</span>
                                </div>

                                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', color: 'var(--white-semi)' }}>
                                    <p style={{ fontSize: '0.95rem', color: 'white', fontStyle: 'italic', margin: 0 }}>"{synergyReport.compatibility_summary || synergyReport.summary}"</p>
                                </div>
                            </div>

                            <div style={{ marginTop: '20px', display: 'flex', flexDirection: 'column', gap: '15px' }}>
                                <div>
                                    <h4 style={{ color: '#10B981', margin: '0 0 5px 0', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <span>💪</span> Synergetic Strengths
                                    </h4>
                                    <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>
                                        {(synergyReport.strengths || synergyReport.key_strengths || []).map((s, idx) => (
                                            <li key={idx} style={{ marginBottom: '4px' }}>{s}</li>
                                        ))}
                                    </ul>
                                </div>

                                <div>
                                    <h4 style={{ color: '#EF4444', margin: '0 0 5px 0', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                        <span>⚠️</span> Potential Friction Points
                                    </h4>
                                    <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>
                                        {(synergyReport.challenges || synergyReport.friction_points || []).map((c, idx) => (
                                            <li key={idx} style={{ marginBottom: '4px' }}>{c}</li>
                                        ))}
                                    </ul>
                                </div>

                                {(synergyReport.coaching_tips || synergyReport.collaboration_tips) && (
                                    <div>
                                        <h4 style={{ color: 'var(--accent-blue)', margin: '0 0 5px 0', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '5px' }}>
                                            <span>💡</span> Collaboration Tips for Managers
                                        </h4>
                                        <ul style={{ margin: 0, paddingLeft: '20px', color: 'var(--white-semi)', fontSize: '0.85rem' }}>
                                            {(synergyReport.coaching_tips || synergyReport.collaboration_tips || []).map((t, idx) => (
                                                <li key={idx} style={{ marginBottom: '4px' }}>{t}</li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '20px' }}>
                        {cards?.character_card ? (
                            <CharacterCard data={cards.character_card} />
                        ) : (
                            <div className="glass-card" style={{ padding: '25px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '200px' }}>
                                <h3 style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '15px', color: 'var(--white)', fontSize: '1.2rem', width: '100%' }}>Character Card</h3>
                                {cards?.raw_cards_json?.analysis_failed ? (
                                    <>
                                        <div style={{ color: '#EF4444', fontSize: '2rem', marginBottom: '10px' }}>⚠️</div>
                                        <p style={{ color: '#EF4444', fontWeight: 'bold' }}>Analysis Failed</p>
                                        <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem', marginTop: '5px', textAlign: 'center' }}>{cards.raw_cards_json.error_message || 'An error occurred during AI processing.'}</p>
                                        <p style={{ color: 'var(--white-semi)', fontSize: '0.8rem', marginTop: '10px', textAlign: 'center' }}>Delete this participant and recreate the invite to try again.</p>
                                    </>
                                ) : participant?.status === 'completed' ? (
                                    <>
                                        <div className="spinner" style={{ border: '3px solid rgba(255,255,255,0.1)', borderTop: '3px solid var(--primary-purple)', borderRadius: '50%', width: '30px', height: '30px', animation: 'spin 1s linear infinite', marginBottom: '15px' }}></div>
                                        <p style={{ color: 'var(--primary-purple)', fontWeight: 'bold', animation: 'pulse 1.5s infinite' }}>Deep AI Analysis in Progress...</p>
                                        <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem', marginTop: '5px' }}>This may take 15-30 seconds.</p>
                                    </>
                                ) : (
                                    <p style={{ color: 'var(--white-semi)' }}>No character card available yet.</p>
                                )}
                            </div>
                        )}

                        {cards?.personality_card ? (
                            <PersonalityCard data={cards.personality_card} />
                        ) : (
                            <div className="glass-card" style={{ padding: '25px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '200px' }}>
                                <h3 style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '15px', color: 'var(--white)', fontSize: '1.2rem', width: '100%' }}>Personality Analysis</h3>
                                {cards?.raw_cards_json?.analysis_failed ? (
                                    <>
                                        <div style={{ color: '#EF4444', fontSize: '2rem', marginBottom: '10px' }}>⚠️</div>
                                        <p style={{ color: '#EF4444', fontWeight: 'bold' }}>Analysis Failed</p>
                                        <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem', marginTop: '5px', textAlign: 'center' }}>Check the Character Card for details.</p>
                                    </>
                                ) : participant?.status === 'completed' ? (
                                    <>
                                        <div className="spinner" style={{ border: '3px solid rgba(255,255,255,0.1)', borderTop: '3px solid var(--accent-blue)', borderRadius: '50%', width: '30px', height: '30px', animation: 'spin 1.2s linear infinite', marginBottom: '15px' }}></div>
                                        <p style={{ color: 'var(--accent-blue)', fontWeight: 'bold', animation: 'pulse 1.5s infinite' }}>Extracting Cognitive Traits...</p>
                                    </>
                                ) : (
                                    <p style={{ color: 'var(--white-semi)' }}>No personality analysis available yet.</p>
                                )}
                            </div>
                        )}
                        
                        {cards?.growth_card && (
                            <GrowthCard data={cards.growth_card} />
                        )}
                    </div>
                </div>
            </div>
        </EnterpriseLayout>
    );
};
