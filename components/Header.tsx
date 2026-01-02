import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Icons } from './icons';
import { Button } from './ui/Button';
import { api } from '../services/api';
import { signOut } from '../services/supabase';
import type { Creator } from '../types';

interface CreatorHeaderProps {
    creator: Creator | null;
}

export const CreatorHeader: React.FC<CreatorHeaderProps> = ({ creator }) => {
    const navigate = useNavigate();
    const location = useLocation();

    const handleLogout = async () => {
        await signOut();
        window.location.hash = '/';
        window.location.reload();
    };
    
    const isDashboard = location.pathname === '/creator/dashboard' || location.pathname === '/creator';
    const isMarketingTemplates = location.pathname.includes('/marketing-templates');
    
    return (
        <header className="sticky top-0 z-10 w-full bg-background/80 backdrop-blur-sm border-b border-primary-purple/30">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/creator/dashboard')}>
                        <Icons.Creator className="h-8 w-8 text-primary-cyan" />
                        <div>
                            <h1 className="text-lg font-bold text-white">Creator Dashboard</h1>
                            <p className="text-xs text-gray-400">{creator?.name}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-4">
                        <nav className="hidden md:flex items-center gap-2">
                            <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => navigate('/creator/dashboard')}
                                className={isDashboard ? 'bg-primary-purple/20 text-primary-cyan' : ''}
                            >
                                Dashboard
                            </Button>
                            <Button 
                                variant="ghost" 
                                size="sm"
                                onClick={() => navigate('/creator/marketing-templates')}
                                className={isMarketingTemplates ? 'bg-primary-purple/20 text-primary-cyan' : ''}
                            >
                                Marketing Templates
                            </Button>
                        </nav>
                        <Button variant="ghost" size="sm" onClick={() => alert('Settings page not implemented yet.')}>
                            <Icons.Settings className="h-5 w-5" />
                        </Button>
                        <Button variant="secondary" size="sm" onClick={handleLogout}>
                            <Icons.Logout className="h-5 w-5" />
                            <span className="hidden sm:inline">Logout</span>
                        </Button>
                    </div>
                </div>
            </div>
        </header>
    );
};
