
import React, { useState, useEffect, useRef } from 'react';
import { HashRouter, Routes, Route, Navigate, Outlet } from 'react-router-dom';
import RoleSelectionPage from './pages/RoleSelectionPage';
import AuthPage from './pages/AuthPage';
import AuthCallbackPage from './pages/AuthCallbackPage';

// Creator Pages
import CreatorDashboardPage from './pages/DashboardPage';
import CreatePackPage from './pages/CreatePackPage';
import PackDetailsPage from './pages/PackDetailsPage';
import AddTemplatePage from './pages/AddTemplatePage';
import MarketingTemplatesPage from './pages/MarketingTemplatesPage';
import AddMarketingTemplatePage from './pages/AddMarketingTemplatePage';
import CompleteProfilePage from './pages/CompleteProfilePage';
// Fix: Corrected import path for CreatorLayout. The component is exported from 'Layout.tsx'.
import { CreatorLayout } from './components/Layout';

// Printer Pages
import PrinterDashboardPage from './pages/PrinterDashboardPage';
import PrinterSettingsPage from './pages/PrinterSettingsPage';
import OrderDetailsPage from './pages/OrderDetailsPage';
import { PrinterLayout } from './components/PrinterLayout';

// Admin Pages
import AdminPage from './pages/AdminPage';

import { api } from './services/api';
import { Spinner } from './components/ui/Spinner';
import { checkIsAdmin } from './utils/admin';
import { supabase } from './services/supabase';
import { getUserType } from './utils/auth';

type UserType = 'creator' | 'printer';

interface Session {
    isAuthenticated: boolean | null;
    userType: UserType | null;
}

// Move ProtectedRoute outside to prevent recreation on every render
const ProtectedRoute: React.FC<{ 
    allowedType: UserType;
    session: Session;
    children: React.ReactElement;
}> = ({ allowedType, session, children }) => {
    if (!session.isAuthenticated) {
        return <Navigate to="/" replace />;
    }
    if (session.userType !== allowedType) {
        // Logged in as wrong user type, redirect to their dashboard
        return <Navigate to={`/${session.userType}/dashboard`} replace />;
    }
    return children;
};

// Home route wrapper to prevent Navigate recreation
const HomeRoute: React.FC<{ session: Session }> = ({ session }) => {
    if (!session.isAuthenticated || !session.userType) {
        return <RoleSelectionPage />;
    }
    return <Navigate to={`/${session.userType}/dashboard`} replace />;
};

// Auth route wrapper to prevent Navigate recreation
const AuthRoute: React.FC<{ session: Session; onAuthSuccess: (userType: UserType) => void }> = ({ session, onAuthSuccess }) => {
    if (!session.isAuthenticated || !session.userType) {
        return <AuthPage onAuthSuccess={onAuthSuccess} />;
    }
    return <Navigate to={`/${session.userType}/dashboard`} replace />;
};

// Admin route wrapper - only accessible to admins
const AdminRoute: React.FC<{ isAdmin: boolean; session: Session; children: React.ReactElement }> = ({ isAdmin, session, children }) => {
    if (!session.isAuthenticated) {
        return <Navigate to="/" replace />;
    }
    if (!isAdmin) {
        return <Navigate to="/" replace />;
    }
    return children;
};

const App: React.FC = () => {
    const [session, setSession] = useState<Session>({ isAuthenticated: null, userType: null });
    const [isAdmin, setIsAdmin] = useState<boolean | null>(null);
    const checkingAuth = useRef(false);

    useEffect(() => {
        // Prevent multiple simultaneous auth checks
        if (checkingAuth.current) return;
        
        checkingAuth.current = true;
        const checkAuth = async () => {
            try {
                const { isAuthenticated, userType } = await api.checkAuth();
                setSession({ isAuthenticated, userType });
                
                // Check if user is admin
                if (isAuthenticated) {
                    const adminStatus = await checkIsAdmin();
                    setIsAdmin(adminStatus);
                } else {
                    setIsAdmin(false);
                }
            } catch (error) {
                console.error('Auth check failed:', error);
                setSession({ isAuthenticated: false, userType: null });
                setIsAdmin(false);
            } finally {
                checkingAuth.current = false;
            }
        };
        checkAuth();

        // Listen for auth state changes (important for OAuth callbacks)
        if (supabase) {
            const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
                if (import.meta.env.DEV) {
                    console.log('Auth state changed:', event, session ? 'Session exists' : 'No session');
                }
                
                if (event === 'SIGNED_IN' && session) {
                    // User just signed in (including OAuth)
                    checkingAuth.current = false; // Reset to allow re-check
                    const userType = getUserType();
                    setSession({ isAuthenticated: true, userType: userType || null });
                    
                    // Check admin status
                    if (userType) {
                        const adminStatus = await checkIsAdmin();
                        setIsAdmin(adminStatus);
                    }
                } else if (event === 'SIGNED_OUT') {
                    // User signed out
                    setSession({ isAuthenticated: false, userType: null });
                    setIsAdmin(false);
                } else if (event === 'TOKEN_REFRESHED' && session) {
                    // Token refreshed, update session
                    const userType = getUserType();
                    setSession({ isAuthenticated: true, userType: userType || null });
                }
            });

            return () => {
                subscription.unsubscribe();
            };
        }
    }, []);

    const handleAuthSuccess = (userType: UserType) => {
        setSession({ isAuthenticated: true, userType });
    };

    if (session.isAuthenticated === null) {
        return <div className="flex items-center justify-center min-h-screen bg-background"><Spinner text="Initializing..." /></div>;
    }


    return (
        <HashRouter>
            <Routes>
                {/* Public Routes */}
                <Route path="/" element={<HomeRoute session={session} />} />
                <Route path="/auth/:userType" element={<AuthRoute session={session} onAuthSuccess={handleAuthSuccess} />} />
                <Route path="/auth/callback" element={<AuthCallbackPage />} />

                {/* Creator Routes */}
                <Route
                    path="/creator"
                    element={<ProtectedRoute allowedType="creator" session={session}><CreatorLayout><Outlet /></CreatorLayout></ProtectedRoute>}
                >
                    <Route path="complete-profile" element={<CompleteProfilePage userType="creator" />} />
                    <Route path="dashboard" element={<CreatorDashboardPage />} />
                    <Route path="packs/new" element={<CreatePackPage />} />
                    <Route path="packs/:packId" element={<PackDetailsPage />} />
                    <Route path="packs/:packId/templates/new" element={<AddTemplatePage />} />
                    <Route path="marketing-templates" element={<MarketingTemplatesPage />} />
                    <Route path="marketing-templates/new" element={<AddMarketingTemplatePage />} />
                </Route>
                
                {/* Printer Routes */}
                 <Route
                    path="/printer"
                    element={<ProtectedRoute allowedType="printer" session={session}><PrinterLayout><Outlet /></PrinterLayout></ProtectedRoute>}
                >
                    <Route path="complete-profile" element={<CompleteProfilePage userType="printer" />} />
                    <Route path="dashboard" element={<PrinterDashboardPage />} />
                    <Route path="orders/:jobId" element={<OrderDetailsPage />} />
                    <Route path="settings" element={<PrinterSettingsPage />} />
                </Route>

                {/* Admin Route - Only accessible to admin users */}
                <Route 
                    path="/admin" 
                    element={
                        <AdminRoute isAdmin={isAdmin === true} session={session}>
                            <AdminPage />
                        </AdminRoute>
                    } 
                />

                {/* Fallback Route */}
                <Route path="*" element={<Navigate to="/" />} />
            </Routes>
        </HashRouter>
    );
};

export default App;