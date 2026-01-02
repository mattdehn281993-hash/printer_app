import React, { useState, useEffect, useCallback } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PrinterHeader } from './PrinterHeader';
import { Spinner } from './ui/Spinner';
import { api } from '../services/api';
import type { Printer } from '../types';

interface PrinterLayoutProps {
    children: React.ReactNode;
}

export const PrinterLayout: React.FC<PrinterLayoutProps> = ({ children }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [printer, setPrinter] = useState<Printer | null>(null);
    const [loading, setLoading] = useState(true);
    const [profileMissing, setProfileMissing] = useState(false);

    const fetchPrinter = useCallback(async () => {
        // Skip fetching if we're on complete-profile page
        if (location.pathname.includes('complete-profile')) {
            setLoading(false);
            return;
        }

        try {
            const printerData = await api.getPrinterProfile();
            if (printerData) {
                setPrinter(printerData);
                setProfileMissing(false);
            } else {
                // Profile doesn't exist - redirect to complete profile
                setProfileMissing(true);
                if (!location.pathname.includes('complete-profile')) {
                    navigate('/printer/complete-profile', { replace: true });
                }
            }
        } catch (error: any) {
            // Treat any error as "profile not found" - allow user to complete profile
            console.log('Printer profile fetch error - treating as profile not found:', error);
            setProfileMissing(true);
            // Only redirect if not already on complete-profile page
            if (!location.pathname.includes('complete-profile')) {
                navigate('/printer/complete-profile', { replace: true });
            }
        } finally {
            setLoading(false);
        }
    }, [navigate, location.pathname]);
    
    useEffect(() => {
        fetchPrinter();
    }, [fetchPrinter]);
    
    // This is a bit of a hack to force a re-render of children when refresh is clicked
    // A better solution would involve a global state manager (like Context or Redux)
    const [refreshKey, setRefreshKey] = useState(0);
    const handleRefresh = () => {
      if (location.pathname.endsWith('dashboard')) {
        setRefreshKey(prev => prev + 1);
      }
    };

    // If profile is missing and we're not on complete-profile page, show loading
    // (redirect will happen in useEffect)
    if (loading || (profileMissing && !location.pathname.includes('complete-profile'))) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <Spinner text="Loading Profile..." />
            </div>
        );
    }

    // If on complete-profile page, don't require printer data
    if (location.pathname.includes('complete-profile')) {
        return <>{children}</>;
    }

    // If profile is still missing after redirect attempt, show error
    if (profileMissing && !printer) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="text-center space-y-4">
                    <p className="text-white">Profile not found. Please complete your profile.</p>
                    <button
                        onClick={() => navigate('/printer/complete-profile')}
                        className="px-4 py-2 bg-primary-purple hover:bg-primary-purple/80 text-white rounded-lg"
                    >
                        Complete Profile
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-background text-white">
            <PrinterHeader printer={printer} onRefresh={handleRefresh} />
            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {React.cloneElement(children as React.ReactElement, { key: refreshKey })}
            </main>
        </div>
    );
};
