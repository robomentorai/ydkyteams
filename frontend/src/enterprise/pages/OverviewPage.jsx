import React, { useEffect, useState } from 'react';
import { EnterpriseLayout } from '../components/EnterpriseLayout';
import { fetchEnterprise } from '../hooks/useEnterpriseApi';
import { useAdmin } from '../hooks/AdminContext';

export const OverviewPage = () => {
    const [overview, setOverview] = useState(null);
    const { admin } = useAdmin();

    useEffect(() => {
        if (!admin?.organization_id) return;
        
        fetchEnterprise(`/overview?organization_id=${admin.organization_id}`)
            .then(res => {
                if (res.success) setOverview(res.overview);
            });
    }, [admin]);

    return (
        <EnterpriseLayout title="Dashboard Overview">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '25px' }}>
                <div className="glass-card-light" style={{ padding: '25px', textAlign: 'center' }}>
                    <h3 style={{ color: 'var(--white-semi)', fontSize: '1rem', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>Total Participants</h3>
                    <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--primary-purple)', textShadow: '0 0 15px rgba(168, 85, 247, 0.4)' }}>{overview?.total_participants || 0}</p>
                </div>
                <div className="glass-card-light" style={{ padding: '25px', textAlign: 'center' }}>
                    <h3 style={{ color: 'var(--white-semi)', fontSize: '1rem', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>Completed</h3>
                    <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#10B981', textShadow: '0 0 15px rgba(16, 185, 129, 0.4)' }}>{overview?.completed_assessments || 0}</p>
                </div>
                <div className="glass-card-light" style={{ padding: '25px', textAlign: 'center' }}>
                    <h3 style={{ color: 'var(--white-semi)', fontSize: '1rem', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>Started</h3>
                    <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: '#F59E0B', textShadow: '0 0 15px rgba(245, 158, 11, 0.4)' }}>{overview?.started_assessments || 0}</p>
                </div>
                <div className="glass-card-light" style={{ padding: '25px', textAlign: 'center' }}>
                    <h3 style={{ color: 'var(--white-semi)', fontSize: '1rem', marginBottom: '10px', textTransform: 'uppercase', letterSpacing: '1px' }}>Pending Invites</h3>
                    <p style={{ fontSize: '2.5rem', fontWeight: 'bold', color: 'var(--accent-blue)', textShadow: '0 0 15px rgba(59, 130, 246, 0.4)' }}>{overview?.pending_invites || 0}</p>
                </div>
            </div>
        </EnterpriseLayout>
    );
};
