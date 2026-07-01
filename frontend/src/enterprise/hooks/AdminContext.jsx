import React, { createContext, useContext, useState, useEffect } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';
import { Navigate } from 'react-router-dom';
import { fetchEnterprise } from './useEnterpriseApi';

const AdminContext = createContext();

export const useAdmin = () => useContext(AdminContext);

export const AdminProvider = ({ children }) => {
    const { user, isLoaded, isSignedIn } = useUser();
    const { signOut } = useClerk();
    const [adminData, setAdminData] = useState(null);
    const [organizations, setOrganizations] = useState([]);
    const [selectedOrgId, setSelectedOrgId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const selectOrganization = (orgId) => {
        setLoading(true);
        localStorage.setItem('ydky_selected_org_id', orgId);
        setSelectedOrgId(orgId);
        
        fetchEnterprise(`/admin/me?clerk_id=${user.id}&organization_id=${orgId}`)
            .then(res => {
                if (res.success) {
                    setAdminData(res.admin);
                    setError(null);
                } else {
                    setAdminData(null);
                    setError(res.error || 'Failed to fetch admin profile for this organization');
                }
                setLoading(false);
            })
            .catch(err => {
                setAdminData(null);
                setError(err.message);
                setLoading(false);
            });
    };

    const createOrganization = async (orgName) => {
        setLoading(true);
        try {
            const adminEmail = user.primaryEmailAddress?.emailAddress || user.emailAddresses?.[0]?.emailAddress || '';
            const adminName = user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim() || 'Admin';
            
            const res = await fetchEnterprise('/admin/organizations', {
                method: 'POST',
                body: JSON.stringify({
                    clerk_id: user.id,
                    name: orgName,
                    admin_email: adminEmail,
                    admin_name: adminName
                })
            });
            
            if (res.success) {
                // Re-fetch all organizations
                const orgsRes = await fetchEnterprise(`/admin/organizations?clerk_id=${user.id}`);
                if (orgsRes.success) {
                    setOrganizations(orgsRes.organizations || []);
                }
                // Automatically select the new organization
                selectOrganization(res.organization.id);
                return { success: true };
            } else {
                setLoading(false);
                return { success: false, error: res.error || 'Failed to create organization' };
            }
        } catch (err) {
            setLoading(false);
            return { success: false, error: err.message };
        }
    };

    useEffect(() => {
        if (!isLoaded) return;
        
        if (isSignedIn && user) {
            setLoading(true);
            fetchEnterprise(`/admin/organizations?clerk_id=${user.id}`)
                .then(res => {
                    if (res.success) {
                        const orgs = res.organizations || [];
                        setOrganizations(orgs);
                        
                        if (orgs.length === 0) {
                            setAdminData(null);
                            setSelectedOrgId(null);
                            setLoading(false);
                        } else {
                            const savedOrgId = localStorage.getItem('ydky_selected_org_id');
                            const exists = orgs.find(o => o.organization_id === savedOrgId);
                            
                            if (exists) {
                                selectOrganization(savedOrgId);
                            } else if (orgs.length === 1) {
                                selectOrganization(orgs[0].organization_id);
                            } else {
                                setAdminData(null);
                                setSelectedOrgId(null);
                                setLoading(false);
                            }
                        }
                    } else {
                        setError(res.error || 'Failed to fetch organizations');
                        setLoading(false);
                    }
                })
                .catch(err => {
                    setError(err.message);
                    setLoading(false);
                });
        } else {
            setAdminData(null);
            setOrganizations([]);
            setSelectedOrgId(null);
            setLoading(false);
        }
    }, [isLoaded, isSignedIn, user]);

    if (!isLoaded || (isSignedIn && loading && !organizations.length)) {
        return (
            <div style={{ background: '#111827', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: 'Inter, sans-serif' }}>
                <div style={{ textAlign: 'center' }}>
                    <div style={{ border: '4px solid rgba(255,255,255,0.1)', borderTop: '4px solid #A855F7', borderRadius: '50%', width: '40px', height: '40px', animation: 'spin 1s linear infinite', margin: '0 auto 15px' }}></div>
                    <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
                    <p>Loading Admin Profile...</p>
                </div>
            </div>
        );
    }

    if (isSignedIn && error && organizations.length === 0) {
        return (
            <div style={{ background: '#111827', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: 'Inter, sans-serif', padding: '20px', textAlign: 'center' }}>
                <h2 style={{ color: '#EF4444', marginBottom: '10px' }}>Connection Error</h2>
                <p style={{ color: '#9CA3AF', maxWidth: '500px' }}>{error}</p>
                <button 
                    onClick={() => signOut()} 
                    style={{ marginTop: '20px', padding: '10px 20px', background: '#374151', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: '500' }}
                >
                    Sign Out
                </button>
            </div>
        );
    }

    return (
        <AdminContext.Provider value={{ 
            admin: adminData, 
            organizations, 
            selectedOrgId, 
            selectOrganization, 
            createOrganization,
            loading,
            error
        }}>
            {children}
        </AdminContext.Provider>
    );
};

export const AdminRouteGuard = ({ children, selectOrgFlow }) => {
    const { admin, loading } = useAdmin();

    if (loading) {
        return (
            <div style={{ background: '#111827', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', fontFamily: 'Inter, sans-serif' }}>
                <p>Loading...</p>
            </div>
        );
    }

    if (!admin && !selectOrgFlow) {
        return <Navigate to="/admin/select-organization" replace />;
    }

    return children;
};
