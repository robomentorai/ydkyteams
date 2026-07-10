import React from 'react';
import { EnterpriseLayout } from '../components/EnterpriseLayout';

export const ReportsPage = () => {
    return (
        <EnterpriseLayout title="PDF Reports Center">
            <div className="glass-card" style={{ padding: '40px', textAlign: 'center', maxWidth: '800px', margin: '40px auto', border: '1px solid rgba(255,255,255,0.1)' }}>
                <div style={{ fontSize: '3rem', marginBottom: '20px' }}>📄</div>
                <h2 style={{ color: 'white', marginBottom: '15px', fontSize: '1.8rem' }}>Exportable Team Reports</h2>
                <p style={{ color: 'var(--white-semi)', fontSize: '1.1rem', lineHeight: '1.6', marginBottom: '30px' }}>
                    Generate, download, and share professional-grade personality diagnostics, team balance charts, and employee dossiers.
                </p>
                <div style={{ display: 'inline-block', background: 'rgba(16, 185, 129, 0.15)', border: '1px solid #10B981', color: 'white', padding: '10px 20px', borderRadius: '30px', fontWeight: 'bold', fontSize: '0.9rem', letterSpacing: '1px', textTransform: 'uppercase' }}>
                    Coming Soon in Phase 2
                </div>
            </div>
        </EnterpriseLayout>
    );
};
