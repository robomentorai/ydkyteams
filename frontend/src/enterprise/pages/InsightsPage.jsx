import React, { useState, useEffect } from 'react';
import { EnterpriseLayout } from '../components/EnterpriseLayout';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';
import { useAdmin } from '../hooks/AdminContext';

export const InsightsPage = () => {
    const { admin } = useAdmin();
    const [insights, setInsights] = useState([]);
    const [selectedCategory, setSelectedCategory] = useState('synergy');
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [genError, setGenError] = useState('');
    const [message, setMessage] = useState('');

    const categories = [
        { id: 'synergy', label: 'Team Synergy', icon: '✨', desc: 'Team-level compatibility, left/right brain distributions, and cross-department synergy.' },
        { id: 'csat', label: 'CSAT & Client Fit', icon: '📞', desc: 'Empathy, customer communication suitability, and client-facing superpowers.' },
        { id: 'retention', label: 'Retention & Support', icon: '❤️', desc: 'Stress management coaching tips, manager support advice, and retention strategies.' },
        { id: 'hiring', label: 'Hiring & Staffing', icon: '🎯', desc: 'Identifying cognitive gaps, hiring profiles, and team building recommendation.' }
    ];

    const loadInsights = () => {
        if (!admin?.organization_id) return;
        setLoading(true);
        fetchEnterprise(`/insights?organization_id=${admin.organization_id}`)
            .then(res => {
                if (res.success) {
                    setInsights(res.insights || []);
                }
            })
            .catch(err => console.error("Error fetching insights:", err))
            .finally(() => setLoading(false));
    };

    useEffect(() => {
        loadInsights();
    }, [admin]);

    const handleGenerate = async () => {
        if (!admin?.organization_id) return;
        setGenerating(true);
        setGenError('');
        setMessage('');
        try {
            const res = await fetchEnterprise(`/insights/generate`, {
                method: 'POST',
                body: JSON.stringify({
                    organization_id: admin.organization_id,
                    category: selectedCategory
                })
            });
            if (res.success) {
                setMessage('Executive insights generated and saved successfully.');
                loadInsights();
            } else {
                setGenError(res.error || 'Failed to generate insights. Ensure at least one participant has completed their assessment.');
            }
        } catch (err) {
            setGenError(err.message || 'An error occurred during generation.');
        } finally {
            setGenerating(false);
        }
    };

    const currentInsight = insights.find(i => i.category === selectedCategory);

    // Simple markdown renderer to make the executive report look extremely premium
    const renderMarkdown = (text) => {
        if (!text) return null;
        
        return text.split('\n').map((line, idx) => {
            const trimmed = line.trim();
            if (trimmed.startsWith('# ')) {
                return <h2 key={idx} style={{ color: 'white', marginTop: '20px', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '10px' }}>{trimmed.replace('# ', '')}</h2>;
            }
            if (trimmed.startsWith('## ')) {
                return <h3 key={idx} style={{ color: 'var(--accent-blue)', marginTop: '15px' }}>{trimmed.replace('## ', '')}</h3>;
            }
            if (trimmed.startsWith('### ')) {
                return <h4 key={idx} style={{ color: 'var(--primary-purple)', marginTop: '10px' }}>{trimmed.replace('### ', '')}</h4>;
            }
            if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
                return <li key={idx} style={{ color: 'var(--white-semi)', marginLeft: '20px', marginBottom: '6px', fontSize: '0.95rem' }}>{trimmed.substring(2)}</li>;
            }
            if (trimmed === '') {
                return <div key={idx} style={{ height: '10px' }} />;
            }
            return <p key={idx} style={{ color: 'var(--white-semi)', lineHeight: '1.6', fontSize: '0.95rem', margin: '0 0 10px 0' }}>{trimmed}</p>;
        });
    };

    return (
        <EnterpriseLayout title="AI Coaching Insights">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 3fr', gap: '30px', alignItems: 'start' }}>
                
                {/* Left side category selection */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    {categories.map(cat => (
                        <div 
                            key={cat.id}
                            onClick={() => {
                                setSelectedCategory(cat.id);
                                setMessage('');
                                setGenError('');
                            }}
                            style={{
                                padding: '15px',
                                borderRadius: '8px',
                                cursor: 'pointer',
                                background: selectedCategory === cat.id ? 'var(--primary-purple)' : 'rgba(255,255,255,0.05)',
                                border: '1px solid rgba(255,255,255,0.1)',
                                transition: 'all 0.3s ease',
                                transform: selectedCategory === cat.id ? 'scale(1.02)' : 'none',
                                boxShadow: selectedCategory === cat.id ? '0 4px 15px rgba(168, 85, 247, 0.4)' : 'none'
                            }}
                        >
                            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '8px' }}>
                                <span style={{ fontSize: '1.2rem' }}>{cat.icon}</span>
                                <span style={{ color: 'white', fontWeight: 'bold', fontSize: '0.95rem' }}>{cat.label}</span>
                            </div>
                            <p style={{ color: selectedCategory === cat.id ? 'rgba(255,255,255,0.9)' : 'var(--white-semi)', fontSize: '0.8rem', margin: 0, lineHeight: '1.4' }}>
                                {cat.desc}
                            </p>
                        </div>
                    ))}
                </div>

                {/* Right side coaching reports */}
                <div className="glass-card" style={{ padding: '30px' }}>
                    {loading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '200px' }}>
                            <div className="spinner" style={{ border: '3px solid rgba(255,255,255,0.1)', borderTop: '3px solid var(--primary-purple)', borderRadius: '50%', width: '30px', height: '30px', animation: 'spin 1s linear infinite' }}></div>
                        </div>
                    ) : generating ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '300px', textAlign: 'center' }}>
                            <div className="spinner" style={{ border: '4px solid rgba(255,255,255,0.1)', borderTop: '4px solid var(--primary-purple)', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite', marginBottom: '20px' }}></div>
                            <h3 style={{ color: 'white', margin: '0 0 10px 0' }}>Dr. Maya Chen is drafting your Executive Report...</h3>
                            <p style={{ color: 'var(--white-semi)', fontSize: '0.9rem', maxWidth: '400px' }}>
                                Aggregating personality archetype clusters, brain dominance weights, and compiling leadership guidelines. This will take 10-20 seconds.
                            </p>
                        </div>
                    ) : (
                        <div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)', paddingBottom: '15px', marginBottom: '20px' }}>
                                <div>
                                    <h2 style={{ color: 'white', margin: 0, fontSize: '1.4rem' }}>
                                        {categories.find(c => c.id === selectedCategory)?.label} Report
                                    </h2>
                                    <span style={{ fontSize: '0.75rem', color: 'var(--white-semi)' }}>
                                        {currentInsight ? `Last updated: ${new Date(currentInsight.updated_at).toLocaleString()}` : 'No report generated yet'}
                                    </span>
                                </div>
                                <button
                                    onClick={handleGenerate}
                                    style={{
                                        background: 'var(--primary-purple)',
                                        color: 'white',
                                        border: 'none',
                                        padding: '8px 16px',
                                        borderRadius: '4px',
                                        cursor: 'pointer',
                                        fontWeight: 'bold',
                                        fontSize: '0.9rem',
                                        boxShadow: '0 4px 10px rgba(168, 85, 247, 0.3)',
                                        transition: 'all 0.2s ease'
                                    }}
                                >
                                    {currentInsight ? 'Regenerate Report' : 'Generate Report'}
                                </button>
                            </div>

                            {message && (
                                <div style={{ background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10B981', color: 'white', padding: '10px', borderRadius: '4px', marginBottom: '15px', fontSize: '0.9rem' }}>
                                    ✅ {message}
                                </div>
                            )}

                            {genError && (
                                <div style={{ background: 'rgba(239, 68, 68, 0.15)', border: '1px solid #EF4444', color: 'white', padding: '10px', borderRadius: '4px', marginBottom: '15px', fontSize: '0.9rem' }}>
                                    ⚠️ {genError}
                                </div>
                            )}

                            {currentInsight ? (
                                <div style={{ padding: '10px 0', overflowY: 'auto', maxHheight: '500px' }}>
                                    {renderMarkdown(currentInsight.insight_text)}
                                </div>
                            ) : (
                                <div style={{ textAlign: 'center', padding: '40px 20px', color: 'var(--white-semi)' }}>
                                    <p style={{ fontSize: '1.1rem', marginBottom: '20px' }}>No report has been generated for this category yet.</p>
                                    <button 
                                        onClick={handleGenerate}
                                        style={{ background: 'transparent', border: '1px solid var(--primary-purple)', color: 'var(--primary-purple)', padding: '8px 20px', borderRadius: '4px', cursor: 'pointer', fontWeight: 'bold' }}
                                    >
                                        Create Executive Report
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>

            </div>
        </EnterpriseLayout>
    );
};
