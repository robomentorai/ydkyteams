import React from 'react';

export const AssessmentCompletePage = () => {
    return (
        <div className="base-background" style={{ display: 'flex', minHeight: '100vh', color: 'white', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
            <div className="glass-card" style={{ maxWidth: '600px', padding: '50px', borderRadius: '15px', textAlign: 'center' }}>
                <div style={{ 
                    width: '80px', height: '80px', 
                    background: 'rgba(16, 185, 129, 0.2)', 
                    border: '2px solid #10B981',
                    boxShadow: '0 0 20px rgba(16, 185, 129, 0.4)',
                    borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 30px' 
                }}>
                    <span style={{ color: '#10B981', fontSize: '40px', textShadow: '0 0 10px rgba(16, 185, 129, 0.8)' }}>✓</span>
                </div>
                <h1 style={{ marginBottom: '20px', color: 'white', fontSize: '2.5rem', textShadow: '0 0 15px rgba(255,255,255,0.3)' }}>Assessment Complete</h1>
                <p style={{ color: 'var(--white-semi)', fontSize: '1.2rem', lineHeight: '1.6' }}>
                    Thank you for completing the assessment. Your submission has been received and shared with the organization administrator. They will follow up with next steps if needed.
                </p>
            </div>
        </div>
    );
};
