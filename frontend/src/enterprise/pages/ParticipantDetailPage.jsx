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
    }, [id, admin]);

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
                </div>
                
                <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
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
