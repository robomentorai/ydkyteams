import React, { createContext, useContext, useState, useEffect } from 'react';
import { useUser, useClerk } from '@clerk/clerk-react';
import { fetchEnterprise } from './useEnterpriseApi';

const AdminContext = createContext();

export const useAdmin = () => useContext(AdminContext);

export const AdminProvider = ({ children }) => {
    const { user, isLoaded, isSignedIn } = useUser();
    const { signOut } = useClerk();
    const [adminData, setAdminData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    useEffect(() => {
        if (!isLoaded) return;
        
        if (isSignedIn && user) {
            setLoading(true);
            fetchEnterprise(`/admin/me?clerk_id=${user.id}`)
                .then(res => {
                    if (res.success) {
                        setAdminData(res.admin);
                    } else {
                        setError(res.error || 'Failed to fetch admin profile');
                    }
                    setLoading(false);
                })
                .catch(err => {
                    setError(err.message);
                    setLoading(false);
                });
        } else {
            setAdminData(null);
            setLoading(false);
        }
    }, [isLoaded, isSignedIn, user]);

    // If still fetching clerk or our API, show loading state
    if (!isLoaded || (isSignedIn && loading)) {
        return <div style={{ background: '#111827', height: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white' }}>Loading Admin Profile...</div>;
    }

    // If clerk is signed in but our DB doesn't have them as an admin
    if (isSignedIn && error) {
        return (
            <div style={{ background: '#111827', height: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'white' }}>
                <h2 style={{ color: '#EF4444' }}>Access Denied</h2>
                <p>{error}</p>
                <p style={{ marginTop: '10px', color: '#9CA3AF' }}>Your Clerk account ({user?.id}) is not registered as an Enterprise Admin in our database.</p>
                <button 
                    onClick={() => signOut()} 
                    style={{ marginTop: '20px', padding: '10px 20px', background: '#374151', color: 'white', border: 'none', borderRadius: '5px', cursor: 'pointer' }}
                >
                    Sign Out
                </button>
            </div>
        );
    }

    return (
        <AdminContext.Provider value={{ admin: adminData }}>
            {children}
        </AdminContext.Provider>
    );
};
