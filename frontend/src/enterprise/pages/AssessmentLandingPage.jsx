import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';

export const AssessmentLandingPage = () => {
    const { token } = useParams();
    const navigate = useNavigate();
    const [invite, setInvite] = useState(null);
    const [error, setError] = useState(null);
    const [agreed, setAgreed] = useState(false);

    useEffect(() => {
        fetchEnterprise(`/assessment/${token}`)
            .then(res => {
                if (res.success) {
                    setInvite(res);
                    if (res.is_valid && res.status === 'pending') {
                        fetchEnterprise(`/assessment/${token}/opened`, { method: 'POST' });
                    }
                } else {
                    setError(res.error || 'Invalid invite');
                }
            });
    }, [token]);

    const handleStart = async () => {
        if (!agreed) return;
        const res = await fetchEnterprise(`/assessment/${token}/start`, { method: 'POST', body: JSON.stringify({}) });
        if (res.success) {
            // Save state and redirect to test
            sessionStorage.setItem('ent_session_id', res.session_uuid);
            sessionStorage.setItem('ent_test_session_id', res.test_session_id);
            sessionStorage.setItem('ent_participant_id', res.participant_id);
            navigate(`/assessment/${token}/test`);
        } else {
            setError(res.error);
        }
    };

    if (error) return <div style={{ color: 'white', padding: '40px' }}><h1>Error</h1><p>{error}</p></div>;
    if (!invite) return <div style={{ color: 'white', padding: '40px' }}>Loading...</div>;

    if (invite.is_completed) return <div style={{ color: 'white', padding: '40px' }}>This assessment has already been completed.</div>;

    return (
        <div className="base-background" style={{ display: 'flex', minHeight: '100vh', color: 'white', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div className="glass-card" style={{ maxWidth: '650px', padding: '40px', borderRadius: '15px' }}>
                <div style={{ textAlign: 'center', marginBottom: '30px' }}>
                    <div style={{ fontSize: '2rem', fontWeight: 'bold', fontFamily: 'Orbitron, sans-serif', marginBottom: '15px' }}>
                        <span style={{ color: 'white', textShadow: '0 0 10px rgba(255,255,255,0.5)' }}>YD</span>
                        <span style={{ color: '#ec4899', textShadow: '0 0 15px rgba(236,72,153,0.8)' }}>KY</span>
                    </div>
                    <h1 style={{ color: 'var(--primary-purple)', fontSize: '1.8rem', textShadow: '0 0 10px rgba(168, 85, 247, 0.4)' }}>Workplace Assessment</h1>
                </div>
                
                <p style={{ fontSize: '1.1rem', color: 'var(--white)', marginBottom: '15px' }}>
                    You have been invited by <strong style={{ color: 'var(--accent-blue)' }}>{invite.organization_name || 'Organization'}</strong> to complete a workplace assessment.
                </p>
                <p style={{ color: 'var(--white-semi)', marginBottom: '15px', lineHeight: '1.6' }}>
                    This assessment includes a short visual exercise and a handwriting upload. Your responses, uploaded handwriting sample, AI-generated analysis, and resulting profile may be visible to the organization administrator for workplace insight, onboarding, hiring-support, or team-fit review.
                </p>
                <p style={{ fontSize: '0.85rem', color: 'rgba(255,255,255,0.4)', fontStyle: 'italic' }}>
                    This tool is intended to support human decision-making and should not be used as the sole basis for hiring, firing, compensation, promotion, or disciplinary decisions.
                </p>
                
                <div style={{ marginTop: '40px', marginBottom: '30px', background: 'rgba(0,0,0,0.3)', padding: '20px', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)' }}>
                    <label style={{ display: 'flex', alignItems: 'flex-start', gap: '15px', cursor: 'pointer' }}>
                        <input 
                            type="checkbox" 
                            checked={agreed} 
                            onChange={e => setAgreed(e.target.checked)} 
                            style={{ marginTop: '5px', width: '18px', height: '18px', accentColor: 'var(--primary-purple)' }} 
                        />
                        <span style={{ color: 'var(--white)', lineHeight: '1.4' }}>I understand and agree to complete this assessment and share my results with {invite.organization_name || 'the organization'}.</span>
                    </label>
                </div>
                
                <button 
                    onClick={handleStart} 
                    disabled={!agreed}
                    className={agreed ? "primary-button" : ""}
                    style={{ 
                        width: '100%', padding: '15px', 
                        background: agreed ? undefined : 'rgba(255,255,255,0.05)', 
                        color: agreed ? 'white' : 'rgba(255,255,255,0.3)', 
                        border: agreed ? 'none' : '1px solid rgba(255,255,255,0.1)', 
                        borderRadius: '8px', 
                        cursor: agreed ? 'pointer' : 'not-allowed', 
                        fontSize: '1.1rem', fontWeight: 'bold',
                        transition: 'all 0.3s ease'
                    }}
                >
                    Start Assessment
                </button>
            </div>
        </div>
    );
};
