import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Icons } from './icons';
import { Button } from './ui/Button';
import { api } from '../services/api';
import { signOut } from '../services/supabase';
import type { Printer } from '../types';

interface PrinterHeaderProps {
    printer: Printer | null;
    onRefresh: () => void;
}

export const PrinterHeader: React.FC<PrinterHeaderProps> = ({ printer, onRefresh }) => {
    const navigate = useNavigate();

    const handleLogout = async () => {
        await signOut();
        window.location.hash = '/';
        window.location.reload();
    };

    return (
        <header className="sticky top-0 z-10 w-full bg-background/80 backdrop-blur-sm border-b border-primary-purple/30">
            <div className="container mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center gap-3 cursor-pointer" onClick={() => navigate('/printer/dashboard')}>
                        <Icons.Printer className="h-8 w-8 text-primary-cyan" />
                        <div>
                            <h1 className="text-lg font-bold text-white">Printer Dashboard</h1>
                            <p className="text-xs text-gray-400">{printer?.business_name}</p>
                        </div>
                    </div>
                    <div className="flex items-center gap-2">
                        <Button variant="ghost" size="icon" onClick={onRefresh}>
                            <Icons.Refresh className="h-5 w-5" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => navigate('/printer/settings')}>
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
