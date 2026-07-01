import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from '@clerk/clerk-react';
import { useBackendUser } from './hooks/useBackendUser';

// Enterprise Pages
import { AdminLogin } from './enterprise/pages/AdminLogin';
import { OverviewPage } from './enterprise/pages/OverviewPage';
import { InviteCenterPage } from './enterprise/pages/InviteCenterPage';
import { EmployeesPage } from './enterprise/pages/EmployeesPage';
import { ParticipantDetailPage } from './enterprise/pages/ParticipantDetailPage';
import { AssessmentLandingPage } from './enterprise/pages/AssessmentLandingPage';
import { AssessmentTestPage } from './enterprise/pages/AssessmentTestPage';
import { AssessmentHandwritingPage } from './enterprise/pages/AssessmentHandwritingPage';
import { AssessmentCompletePage } from './enterprise/pages/AssessmentCompletePage';

import { AdminProvider, AdminRouteGuard } from './enterprise/hooks/AdminContext';
import { SelectOrganizationPage } from './enterprise/pages/SelectOrganizationPage';

const ProtectedAdminRoute = ({ children, selectOrgFlow }) => {
    const { isSignedIn, isLoaded } = useAuth();
    if (!isLoaded) return <div style={{ background: '#111827', height: '100vh' }}></div>;
    if (!isSignedIn) return <Navigate to="/login" />;
    return (
        <AdminProvider>
            <AdminRouteGuard selectOrgFlow={selectOrgFlow}>
                {children}
            </AdminRouteGuard>
        </AdminProvider>
    );
};

function App() {
    return (
        <Router>
            <Routes>
                {/* Admin Auth */}
                <Route path="/login" element={<AdminLogin />} />
                <Route path="/" element={<Navigate to="/login" />} />

                {/* Admin Dashboard */}
                <Route path="/admin/select-organization" element={<ProtectedAdminRoute selectOrgFlow><SelectOrganizationPage /></ProtectedAdminRoute>} />
                <Route path="/admin/overview" element={<ProtectedAdminRoute><OverviewPage /></ProtectedAdminRoute>} />
                <Route path="/admin/invites" element={<ProtectedAdminRoute><InviteCenterPage /></ProtectedAdminRoute>} />
                <Route path="/admin/employees" element={<ProtectedAdminRoute><EmployeesPage /></ProtectedAdminRoute>} />
                <Route path="/admin/employees/:id" element={<ProtectedAdminRoute><ParticipantDetailPage /></ProtectedAdminRoute>} />

                {/* Participant Assessment Flow (No Auth Required) */}
                <Route path="/assessment/:token" element={<AssessmentLandingPage />} />
                <Route path="/assessment/:token/test" element={<AssessmentTestPage />} />
                <Route path="/assessment/:token/handwriting" element={<AssessmentHandwritingPage />} />
                <Route path="/assessment/:token/complete" element={<AssessmentCompletePage />} />
                
                {/* Fallback */}
                <Route path="*" element={<Navigate to="/login" />} />
            </Routes>
        </Router>
    );
}

export default App;
