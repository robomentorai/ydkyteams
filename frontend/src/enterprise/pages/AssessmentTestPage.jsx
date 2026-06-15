import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';

export const AssessmentTestPage = () => {
    const { token } = useParams();
    const navigate = useNavigate();
    const [question, setQuestion] = useState(null);
    const [progress, setProgress] = useState({ current: 1, total: 1 });
    const [loading, setLoading] = useState(true);

    const testSessionId = sessionStorage.getItem('ent_test_session_id');
    const sessionUuid = sessionStorage.getItem('ent_session_id');

    useEffect(() => {
        if (!testSessionId) {
            navigate(`/assessment/${token}`);
            return;
        }
        loadQuestion();
    }, []);

    const loadQuestion = async () => {
        setLoading(true);
        const res = await fetch(`/api/session/${testSessionId}/question`);
        const data = await res.json();
        if (data.success) {
            setQuestion(data.question);
            setProgress(data.progress);
        } else if (data.error === 'Session already completed') {
            navigate(`/assessment/${token}/handwriting`);
        }
        setLoading(false);
    };

    const handleAnswer = async (optionId) => {
        const res = await fetchEnterprise(`/assessment/${token}/answer`, {
            method: 'POST',
            body: JSON.stringify({
                test_session_id: testSessionId,
                session_uuid: sessionUuid,
                option_id: optionId
            })
        });
        if (res.success) {
            if (res.session_completed) {
                sessionStorage.setItem('ent_brain_analysis', JSON.stringify(res.analysis));
                navigate(`/assessment/${token}/handwriting`);
            } else {
                setQuestion(res.question);
                setProgress(res.progress);
            }
        }
    };

    if (loading) return <div className="base-background" style={{ minHeight: '100vh', color: 'white', padding: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading...</div>;
    if (!question) return <div className="base-background" style={{ minHeight: '100vh', color: 'white', padding: '40px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Error loading question</div>;

    return (
        <div className="base-background" style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh', color: 'white', alignItems: 'center', padding: '40px 20px', justifyContent: 'center' }}>
            <div className="glass-card" style={{ maxWidth: '800px', width: '100%', padding: '40px', borderRadius: '15px' }}>
                <div style={{ marginBottom: '30px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ fontSize: '1rem', color: 'var(--accent-blue)', textTransform: 'uppercase', letterSpacing: '2px', fontWeight: 'bold' }}>
                        Question {progress.current} <span style={{ color: 'var(--white-semi)' }}>of {progress.total}</span>
                    </div>
                    <div style={{ background: 'rgba(255,255,255,0.1)', padding: '5px 15px', borderRadius: '20px', fontSize: '0.85rem', color: 'var(--primary-purple)' }}>
                        Visual Assessment
                    </div>
                </div>
                
                <div style={{ textAlign: 'center', marginBottom: '40px' }}>
                    <h2 style={{ marginBottom: question.image_url ? '20px' : '0', fontSize: '1.8rem', lineHeight: '1.4', color: 'white', textShadow: '0 0 10px rgba(255,255,255,0.3)' }}>{question.question}</h2>
                    {question.image_url && (
                        <div style={{ display: 'inline-block', padding: '15px', background: 'rgba(255,255,255,0.02)', borderRadius: '15px', border: '1px solid rgba(255,255,255,0.05)', marginTop: '20px', boxShadow: '0 0 20px rgba(168, 85, 247, 0.1)' }}>
                            <img 
                                src={question.image_url} 
                                alt="Assessment visual" 
                                style={{ maxWidth: '100%', maxHeight: '350px', borderRadius: '10px', objectFit: 'contain' }} 
                            />
                        </div>
                    )}
                </div>
                
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
                    {question.answer_options.map(opt => (
                        <button 
                            key={opt.id} 
                            onClick={() => handleAnswer(opt.id)}
                            style={{ 
                                padding: '25px', background: 'rgba(255,255,255,0.05)', color: 'white', 
                                border: '1px solid rgba(255,255,255,0.1)', borderRadius: '12px', 
                                cursor: 'pointer', fontSize: '1.1rem', textAlign: 'center',
                                transition: 'all 0.2s ease', backdropFilter: 'blur(10px)',
                                boxShadow: '0 4px 6px rgba(0,0,0,0.1)'
                            }}
                            onMouseOver={(e) => { 
                                e.currentTarget.style.background = 'rgba(168, 85, 247, 0.15)'; 
                                e.currentTarget.style.border = '1px solid var(--primary-purple)';
                                e.currentTarget.style.boxShadow = '0 0 15px rgba(168, 85, 247, 0.3)';
                            }}
                            onMouseOut={(e) => { 
                                e.currentTarget.style.background = 'rgba(255,255,255,0.05)'; 
                                e.currentTarget.style.border = '1px solid rgba(255,255,255,0.1)';
                                e.currentTarget.style.boxShadow = '0 4px 6px rgba(0,0,0,0.1)';
                            }}
                        >
                            {opt.text}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};
