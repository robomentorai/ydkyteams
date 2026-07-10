import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { EnterpriseLayout } from '../components/EnterpriseLayout';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';
import { useAdmin } from '../hooks/AdminContext';

export const OverviewPage = () => {
    const [overview, setOverview] = useState(null);
    const { admin } = useAdmin();
    const navigate = useNavigate();

    useEffect(() => {
        if (!admin?.organization_id) return;
        
        fetchEnterprise(`/overview?organization_id=${admin.organization_id}`)
            .then(res => {
                if (res.success) setOverview(res.overview);
            });
    }, [admin]);

    const personaData = overview?.persona_distribution || {};
    const personaKeys = Object.keys(personaData);
    const depts = overview?.department_completion_summary || {};
    const deptKeys = Object.keys(depts);
    const activities = overview?.recent_activity || [];

    const leftBrain = overview?.average_brain_balance?.left_percentage || 50.0;
    const rightBrain = overview?.average_brain_balance?.right_percentage || 50.0;

    return (
        <EnterpriseLayout title="Dashboard Overview">
            {/* Stat Cards */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '25px', marginBottom: '30px' }}>
                <div className="glass-card-light" style={{ padding: '25px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <h3 style={{ color: 'var(--white-semi)', fontSize: '0.85rem', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>Total Participants</h3>
                    <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--primary-purple)', textShadow: '0 0 15px rgba(168, 85, 247, 0.4)', margin: 0 }}>{overview?.total_participants || 0}</p>
                </div>
                <div className="glass-card-light" style={{ padding: '25px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <h3 style={{ color: 'var(--white-semi)', fontSize: '0.85rem', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>Completed</h3>
                    <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#10B981', textShadow: '0 0 15px rgba(16, 185, 129, 0.4)', margin: 0 }}>{overview?.completed_assessments || 0}</p>
                </div>
                <div className="glass-card-light" style={{ padding: '25px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <h3 style={{ color: 'var(--white-semi)', fontSize: '0.85rem', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>Started</h3>
                    <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#F59E0B', textShadow: '0 0 15px rgba(245, 158, 11, 0.4)', margin: 0 }}>{overview?.started_assessments || 0}</p>
                </div>
                <div className="glass-card-light" style={{ padding: '25px', textAlign: 'center', border: '1px solid rgba(255,255,255,0.08)' }}>
                    <h3 style={{ color: 'var(--white-semi)', fontSize: '0.85rem', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>Pending Invites</h3>
                    <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--accent-blue)', textShadow: '0 0 15px rgba(59, 130, 246, 0.4)', margin: 0 }}>{overview?.pending_invites || 0}</p>
                </div>
            </div>

            {/* Main Visuals Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '30px', marginBottom: '30px' }}>
                {/* Persona Distribution */}
                <div className="glass-card" style={{ padding: '30px', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <h3 style={{ color: 'white', margin: '0 0 20px 0', fontSize: '1.2rem', fontWeight: 'bold' }}>Persona Distribution</h3>
                    {personaKeys.length === 0 ? (
                        <div style={{ color: 'var(--white-semi)', fontStyle: 'italic', textAlign: 'center', padding: '40px 0' }}>No archetype data available yet.</div>
                    ) : (
                        <div>
                            {personaKeys.map(key => {
                                const count = personaData[key];
                                const maxCount = Math.max(...Object.values(personaData), 1);
                                const percentage = (count / maxCount) * 100;
                                return (
                                    <div key={key} style={{ marginBottom: '20px' }}>
                                        <div style={{ display: 'flex', justifyContent: 'space-between', color: 'white', marginBottom: '6px', fontSize: '0.9rem' }}>
                                            <span style={{ fontWeight: '500' }}>{key}</span>
                                            <span style={{ fontWeight: 'bold', color: 'var(--primary-purple)' }}>{count}</span>
                                        </div>
                                        <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.05)', borderRadius: '4px', overflow: 'hidden' }}>
                                            <div style={{ width: `${percentage}%`, height: '100%', background: 'linear-gradient(90deg, var(--accent-blue), var(--primary-purple))', borderRadius: '4px' }}></div>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>

                {/* Brain Balance */}
                <div className="glass-card" style={{ padding: '30px', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                    <div>
                        <h3 style={{ color: 'white', margin: '0 0 20px 0', fontSize: '1.2rem', fontWeight: 'bold' }}>Company Brain Balance</h3>
                        <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem', lineHeight: '1.5', marginBottom: '25px' }}>
                            Calculates the average logic vs. intuition scores based on completed visual cognitive sessions.
                        </p>
                        
                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', color: 'white', marginBottom: '15px' }}>
                            <div style={{ textAlign: 'left' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--accent-blue)', textTransform: 'uppercase', letterSpacing: '1px' }}>Left Logic</div>
                                <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--accent-blue)' }}>{leftBrain}%</div>
                            </div>
                            <div style={{ textAlign: 'right' }}>
                                <div style={{ fontSize: '0.75rem', color: 'var(--primary-purple)', textTransform: 'uppercase', letterSpacing: '1px' }}>Right Intuition</div>
                                <div style={{ fontSize: '1.8rem', fontWeight: 'bold', color: 'var(--primary-purple)' }}>{rightBrain}%</div>
                            </div>
                        </div>
                        <div style={{ position: 'relative', width: '100%', height: '14px', background: 'rgba(255,255,255,0.05)', borderRadius: '7px', overflow: 'hidden', display: 'flex' }}>
                            <div style={{ width: `${leftBrain}%`, height: '100%', background: 'linear-gradient(90deg, #3B82F6, #6366F1)' }}></div>
                            <div style={{ width: `${rightBrain}%`, height: '100%', background: 'linear-gradient(90deg, #8B5CF6, #EC4899)' }}></div>
                            <div style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: '2px', background: 'rgba(255,255,255,0.4)' }}></div>
                        </div>
                    </div>
                    
                    <div style={{ marginTop: '20px', background: 'rgba(255,255,255,0.02)', padding: '12px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', fontSize: '0.85rem', color: 'var(--white-semi)', display: 'flex', gap: '8px' }}>
                        <span>💡</span>
                        <span>Your team shows a balanced cognitive spread favoring structured logic and creative synthesis.</span>
                    </div>
                </div>
            </div>

            {/* Activities & Departments Row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))', gap: '30px' }}>
                {/* Recent Activity */}
                <div className="glass-card" style={{ padding: '30px', border: '1px solid rgba(255,255,255,0.1)' }}>
                    <h3 style={{ color: 'white', margin: '0 0 20px 0', fontSize: '1.2rem', fontWeight: 'bold' }}>Recent Workspace Activity</h3>
                    {activities.length === 0 ? (
                        <div style={{ color: 'var(--white-semi)', fontStyle: 'italic', textAlign: 'center', padding: '40px 0' }}>No activity logged yet.</div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column' }}>
                            {activities.map(act => (
                                <div key={act.id} style={{ display: 'flex', gap: '15px', padding: '12px 0', borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                                    <span style={{ fontSize: '1.2rem', marginTop: '2px' }}>
                                        {act.event_type === 'invite_created' ? '📩' : 
                                         act.event_type === 'invite_opened' ? '📖' : 
                                         act.event_type === 'assessment_started' ? '⏳' : 
                                         act.event_type === 'assessment_completed' ? '✅' : '⚙️'}
                                    </span>
                                    <div style={{ flex: 1 }}>
                                        <div style={{ color: 'white', fontSize: '0.9rem', fontWeight: '500' }}>{act.event_message}</div>
                                        <div style={{ color: 'rgba(255,255,255,0.4)', fontSize: '0.75rem', marginTop: '3px' }}>
                                            {new Date(act.created_at).toLocaleString()}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Management and Departments */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '30px' }}>
                    {/* Quick Actions */}
                    <div className="glass-card" style={{ padding: '30px', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <h3 style={{ color: 'white', margin: '0 0 20px 0', fontSize: '1.2rem', fontWeight: 'bold' }}>Quick Actions</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
                            <button 
                                onClick={() => navigate('/admin/invites')} 
                                className="primary-button" 
                                style={{ padding: '12px 15px', borderRadius: '8px', fontSize: '0.9rem' }}
                            >
                                Invite Employees
                            </button>
                            <button 
                                onClick={() => navigate('/admin/employees')} 
                                style={{ 
                                    background: 'rgba(255,255,255,0.05)', 
                                    border: '1px solid rgba(255,255,255,0.1)', 
                                    color: 'white', 
                                    padding: '12px 15px', 
                                    borderRadius: '8px', 
                                    fontSize: '0.9rem', 
                                    cursor: 'pointer',
                                    transition: 'background 0.2s' 
                                }} 
                                onMouseOver={e => e.target.style.background = 'rgba(255,255,255,0.1)'} 
                                onMouseOut={e => e.target.style.background = 'rgba(255,255,255,0.05)'}
                            >
                                Employees List
                            </button>
                        </div>
                    </div>

                    {/* Department Progress */}
                    <div className="glass-card" style={{ padding: '30px', border: '1px solid rgba(255,255,255,0.1)' }}>
                        <h3 style={{ color: 'white', margin: '0 0 20px 0', fontSize: '1.2rem', fontWeight: 'bold' }}>Department Progress</h3>
                        {deptKeys.length === 0 ? (
                            <div style={{ color: 'var(--white-semi)', fontStyle: 'italic', textAlign: 'center', padding: '20px 0' }}>No department data available.</div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                                {deptKeys.map(key => {
                                    const { total, completed } = depts[key];
                                    const rate = total > 0 ? Math.round((completed / total) * 100) : 0;
                                    return (
                                        <div key={key} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid rgba(255,255,255,0.03)' }}>
                                            <span style={{ color: 'white', fontWeight: '500', fontSize: '0.95rem' }}>{key}</span>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                                                <span style={{ color: 'var(--white-semi)', fontSize: '0.85rem' }}>{completed}/{total} Completed</span>
                                                <span style={{ 
                                                    background: rate === 100 ? 'rgba(16, 185, 129, 0.2)' : 'rgba(245, 158, 11, 0.2)', 
                                                    color: rate === 100 ? '#10B981' : '#F59E0B', 
                                                    padding: '2px 8px', 
                                                    borderRadius: '10px', 
                                                    fontSize: '0.75rem', 
                                                    fontWeight: 'bold' 
                                                }}>
                                                    {rate}%
                                                </span>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </EnterpriseLayout>
    );
};

