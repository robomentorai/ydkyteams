import React from 'react';
import { EnterpriseLayout } from '../components/EnterpriseLayout';

export const InsightsPage = () => {
    return (
        <EnterpriseLayout title="AI Insights">
            <div className="glass-card" style={{ padding: '40px', textAlign: 'center', maxWidth: '800px', margin: '40px auto', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '20px' }}>💡</div>
                <h2 style={{ color: 'white', marginBottom: '15px', fontSize: '1.8rem' }}>AI-Driven Workplace Insights</h2>
                <p style={{ color: 'var(--white-semi)', fontSize: '1.1rem', lineHeight: '1.6', marginBottom: '30px' }}>
                    Leverage advanced handwriting and visual diagnostics to obtain communication patterns, productivity profiles, and custom coaching prompts for your teams.
                </p>
                <div style={{ display: 'inline-block', background: 'rgba(59, 130, 246, 0.15)', border: '1px solid var(--accent-blue)', color: 'white', padding: '10px 20px', borderRadius: '30px', fontWeight: 'bold', fontSize: '0.9rem', letterSpacing: '1px', textTransform: 'uppercase' }}>
                    Coming Soon in Phase 2
                </div>
            </div>
        </EnterpriseLayout>
    );
};
