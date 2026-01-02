import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { CreatorHeader } from './Header';
import { Spinner } from './ui/Spinner';
import { api } from '../services/api';
import type { Creator } from '../types';

interface CreatorLayoutProps {
    children: React.ReactNode;
}

export const CreatorLayout: React.FC<CreatorLayoutProps> = ({ children }) => {
    const navigate = useNavigate();
    const location = useLocation();
    const [creator, setCreator] = useState<Creator | null>(null);
    const [loading, setLoading] = useState(true);
    const [profileMissing, setProfileMissing] = useState(false);

    useEffect(() => {
        // Skip fetching if we're on complete-profile page
        if (location.pathname.includes('complete-profile')) {
            setLoading(false);
            return;
        }

        const fetchCreator = async () => {
            try {
                const creatorData = await api.getCreatorProfile();
                setCreator(creatorData);
                setProfileMissing(false);
            } catch (error: any) {
                // If profile not found, mark as missing (don't block access)
                if (error.message === 'Creator profile not found' || error.message?.includes('not found')) {
                    setProfileMissing(true);
                    // Only redirect if not already on complete-profile page
                    if (!location.pathname.includes('complete-profile')) {
                        navigate('/creator/complete-profile', { replace: true });
                    }
                } else {
                    // Only log unexpected errors
                    console.error("Failed to fetch creator profile", error);
                }
            } finally {
                setLoading(false);
            }
        };
        fetchCreator();
    }, [navigate, location.pathname]);

    // If profile is missing and we're not on complete-profile page, show loading
    // (redirect will happen in useEffect)
    if (loading || (profileMissing && !location.pathname.includes('complete-profile'))) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <Spinner text="Loading Profile..." />
            </div>
        );
    }

    // If on complete-profile page, don't require creator data
    if (location.pathname.includes('complete-profile')) {
        return <>{children}</>;
    }

    // If profile is still missing after redirect attempt, show error
    if (profileMissing && !creator) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background">
                <div className="text-center space-y-4">
                    <p className="text-white">Profile not found. Please complete your profile.</p>
                    <button
                        onClick={() => navigate('/creator/complete-profile')}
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
            <CreatorHeader creator={creator} />
            <main className="container mx-auto px-4 sm:px-6 lg:px-8 py-8">
                {children}
            </main>
        </div>
    );
};