import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Icons } from '../components/icons';
import { Card } from '../components/ui/Card';

const RoleSelectionPage: React.FC = () => {
    const navigate = useNavigate();

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 text-center">
            <div className="mb-12">
                <Icons.Business className="mx-auto h-16 w-16 text-primary-cyan" />
                <h1 className="mt-6 text-4xl font-extrabold text-white">Welcome to the FotoStudio AI Portal</h1>
                <p className="mt-2 text-lg text-gray-400">Please select your role to continue.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 max-w-4xl w-full">
                <div onClick={() => navigate('/auth/creator')} className="cursor-pointer group">
                    <Card className="p-10 text-center transition-all duration-300 group-hover:scale-105 group-hover:border-primary-cyan">
                        <Icons.Creator className="mx-auto h-20 w-20 text-primary-cyan mb-4 transition-transform group-hover:scale-110" />
                        <h2 className="text-3xl font-bold text-white">I'm a Creator</h2>
                        <p className="text-gray-400 mt-2">Manage and upload your AI prompt packs.</p>
                    </Card>
                </div>
                 <div onClick={() => navigate('/auth/printer')} className="cursor-pointer group">
                    <Card className="p-10 text-center transition-all duration-300 group-hover:scale-105 group-hover:border-primary-cyan">
                        <Icons.Printer className="mx-auto h-20 w-20 text-primary-cyan mb-4 transition-transform group-hover:scale-110" />
                        <h2 className="text-3xl font-bold text-white">I'm a Printer</h2>
                        <p className="text-gray-400 mt-2">Manage print jobs and your business profile.</p>
                    </Card>
                </div>
            </div>
        </div>
    );
};

export default RoleSelectionPage;
