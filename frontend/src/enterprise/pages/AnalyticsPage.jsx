import React, { useState, useEffect } from 'react';
import { EnterpriseLayout } from '../components/EnterpriseLayout';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';
import { useAdmin } from '../hooks/AdminContext';

export const AnalyticsPage = () => {
    const { admin } = useAdmin();
    const [analytics, setAnalytics] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!admin?.organization_id) return;
        setLoading(true);
        fetchEnterprise(`/analytics?organization_id=${admin.organization_id}`)
            .then(res => {
                if (res.success) {
                    setAnalytics(res.analytics);
                } else {
                    setError(res.error || 'Failed to fetch analytics');
                }
            })
            .catch(err => setError(err.message || 'An error occurred'))
            .finally(() => setLoading(false));
    }, [admin]);

    if (loading) {
        return (
            <EnterpriseLayout title="Team Analytics">
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px' }}>
                    <div className="spinner" style={{ border: '4px solid rgba(255,255,255,0.1)', borderTop: '4px solid var(--primary-purple)', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite', marginBottom: '20px' }}></div>
                    <p style={{ color: 'var(--white-semi)' }}>Compiling organizational analytics...</p>
                </div>
            </EnterpriseLayout>
        );
    }

    if (error || !analytics) {
        return (
            <EnterpriseLayout title="Team Analytics">
                <div className="glass-card" style={{ padding: '30px', textAlign: 'center', maxWidth: '600px', margin: '40px auto', border: '1px solid rgba(239, 68, 68, 0.3)' }}>
                    <p style={{ color: '#EF4444', fontSize: '1.2rem', fontWeight: 'bold' }}>⚠️ Error Loading Analytics</p>
                    <p style={{ color: 'var(--white-semi)', marginTop: '10px' }}>{error || 'No analytics data returned.'}</p>
                </div>
            </EnterpriseLayout>
        );
    }

    const {
        total_participants,
        completed_assessments,
        department_breakdown,
        location_breakdown,
        role_distribution,
        persona_distribution,
        cognitive_profiles
    } = analytics;

    const completionRate = total_participants > 0 ? Math.round((completed_assessments / total_participants) * 100) : 0;

    // Helper for rendering horizontal progress meters
    const ProgressBar = ({ value, max = 100, color = 'var(--primary-purple)' }) => {
        const percent = Math.min(100, Math.max(0, (value / max) * 100));
        return (
            <div style={{ width: '100%', height: '8px', background: 'rgba(255,255,255,0.1)', borderRadius: '4px', overflow: 'hidden' }}>
                <div style={{ width: `${percent}%`, height: '100%', background: color, borderRadius: '4px', transition: 'width 0.8s ease-out' }}></div>
            </div>
        );
    };

    // Helper for rendering department brain split
    const BrainSplitMeter = ({ left, right }) => {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', width: '100%' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--white-semi)' }}>
                    <span>Left (Logic): {left}%</span>
                    <span>Right (Creative): {right}%</span>
                </div>
                <div style={{ display: 'flex', width: '100%', height: '8px', borderRadius: '4px', overflow: 'hidden' }}>
                    <div style={{ width: `${left}%`, background: 'var(--accent-blue)', height: '100%' }}></div>
                    <div style={{ width: `${right}%`, background: 'var(--primary-purple)', height: '100%' }}></div>
                </div>
            </div>
        );
    };

    return (
        <EnterpriseLayout title="Team Analytics">
            {/* Row 1: KPI Stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '20px', marginBottom: '30px' }}>
                <div className="glass-card-light" style={{ padding: '20px' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--white-semi)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Team Size</span>
                    <h2 style={{ fontSize: '2.2rem', color: 'white', margin: '10px 0 0 0' }}>{total_participants}</h2>
                    <span style={{ fontSize: '0.75rem', color: 'var(--white-semi)' }}>Active invited members</span>
                </div>
                <div className="glass-card-light" style={{ padding: '20px' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--white-semi)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Completions</span>
                    <h2 style={{ fontSize: '2.2rem', color: '#10B981', margin: '10px 0 0 0' }}>{completed_assessments}</h2>
                    <span style={{ fontSize: '0.75rem', color: 'var(--white-semi)' }}>Finished cognitive tests</span>
                </div>
                <div className="glass-card-light" style={{ padding: '20px' }}>
                    <span style={{ fontSize: '0.8rem', color: 'var(--white-semi)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Completion Rate</span>
                    <h2 style={{ fontSize: '2.2rem', color: 'var(--accent-blue)', margin: '10px 0 0 0' }}>{completionRate}%</h2>
                    <div style={{ marginTop: '10px' }}>
                        <ProgressBar value={completionRate} color="var(--accent-blue)" />
                    </div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '30px', marginBottom: '30px' }}>
                {/* Column 1: Department Brain Dominance table */}
                <div className="glass-card" style={{ padding: '25px' }}>
                    <h3 style={{ margin: '0 0 20px 0', fontSize: '1.1rem', color: 'white', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px' }}>Department Cognitive Profiling</h3>
                    {department_breakdown.length === 0 ? (
                        <p style={{ color: 'var(--white-semi)' }}>No department data available yet.</p>
                    ) : (
                        <div style={{ overflowX: 'auto' }}>
                            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
                                <thead>
                                    <tr style={{ borderBottom: '1px solid rgba(255,255,255,0.1)', color: 'white', fontSize: '0.85rem' }}>
                                        <th style={{ padding: '12px' }}>Department</th>
                                        <th style={{ padding: '12px' }}>Members</th>
                                        <th style={{ padding: '12px' }}>Completed</th>
                                        <th style={{ padding: '12px', width: '240px' }}>Average Brain Balance</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {department_breakdown.map((dept, idx) => (
                                        <tr key={idx} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', color: 'var(--white-semi)', fontSize: '0.9rem' }}>
                                            <td style={{ padding: '12px', color: 'white', fontWeight: 'bold' }}>{dept.name}</td>
                                            <td style={{ padding: '12px' }}>{dept.total}</td>
                                            <td style={{ padding: '12px' }}>{dept.completed}</td>
                                            <td style={{ padding: '12px' }}>
                                                <BrainSplitMeter 
                                                    left={dept.average_brain_balance.left} 
                                                    right={dept.average_brain_balance.right} 
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                {/* Column 2: Cognitive Styles */}
                <div className="glass-card" style={{ padding: '25px' }}>
                    <h3 style={{ margin: '0 0 20px 0', fontSize: '1.1rem', color: 'white', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px' }}>Cognitive Distribution</h3>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'white', fontSize: '0.85rem', marginBottom: '6px' }}>
                                <span>Left-Brain Analytical</span>
                                <strong>{cognitive_profiles.left_dominant} members</strong>
                            </div>
                            <ProgressBar value={cognitive_profiles.left_dominant} max={Math.max(1, completed_assessments)} color="var(--accent-blue)" />
                        </div>
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'white', fontSize: '0.85rem', marginBottom: '6px' }}>
                                <span>Right-Brain Creative</span>
                                <strong>{cognitive_profiles.right_dominant} members</strong>
                            </div>
                            <ProgressBar value={cognitive_profiles.right_dominant} max={Math.max(1, completed_assessments)} color="var(--primary-purple)" />
                        </div>
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', color: 'white', fontSize: '0.85rem', marginBottom: '6px' }}>
                                <span>Balanced/Synergistic</span>
                                <strong>{cognitive_profiles.balanced} members</strong>
                            </div>
                            <ProgressBar value={cognitive_profiles.balanced} max={Math.max(1, completed_assessments)} color="#10B981" />
                        </div>
                    </div>
                </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '30px' }}>
                {/* Persona archetype distribution */}
                <div className="glass-card" style={{ padding: '25px' }}>
                    <h3 style={{ margin: '0 0 20px 0', fontSize: '1.1rem', color: 'white', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px' }}>Persona Breakdown</h3>
                    {Object.keys(persona_distribution).length === 0 ? (
                        <p style={{ color: 'var(--white-semi)' }}>No persona cards generated yet.</p>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                            {Object.entries(persona_distribution).map(([persona, count], idx) => (
                                <div key={idx}>
                                    <div style={{ display: 'flex', justifyContent: 'space-between', color: 'white', fontSize: '0.85rem', marginBottom: '6px' }}>
                                        <span style={{ textTransform: 'capitalize', fontWeight: 'bold' }}>{persona}</span>
                                        <strong>{count}</strong>
                                    </div>
                                    <ProgressBar value={count} max={Math.max(1, completed_assessments)} color="var(--primary-purple)" />
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Locations and roles details */}
                <div className="glass-card" style={{ padding: '25px' }}>
                    <h3 style={{ margin: '0 0 20px 0', fontSize: '1.1rem', color: 'white', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px' }}>Geographic & Role Overview</h3>
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                        <div>
                            <h4 style={{ color: 'var(--accent-blue)', margin: '0 0 10px 0', fontSize: '0.9rem' }}>Locations</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {location_breakdown.map((loc, idx) => (
                                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--white-semi)', fontSize: '0.85rem' }}>
                                        <span>{loc.name}</span>
                                        <strong>{loc.total} ({loc.completed} completed)</strong>
                                    </div>
                                ))}
                            </div>
                        </div>
                        <div>
                            <h4 style={{ color: 'var(--primary-purple)', margin: '0 0 10px 0', fontSize: '0.9rem' }}>Top Roles</h4>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                {role_distribution.slice(0, 5).map((role, idx) => (
                                    <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--white-semi)', fontSize: '0.85rem' }}>
                                        <span>{role.name}</span>
                                        <strong>{role.total}</strong>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </EnterpriseLayout>
    );
};
