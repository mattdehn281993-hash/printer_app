
import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { Icons } from '../components/icons';
import { Alert } from '../components/ui/Alert';
import { api } from '../services/api';
import type { Stats, PromptPack, Creator } from '../types';

const DashboardPage: React.FC = () => {
    const [stats, setStats] = useState<Stats | null>(null);
    const [packs, setPacks] = useState<PromptPack[]>([]);
    const [creator, setCreator] = useState<Creator | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const navigate = useNavigate();
    const location = useLocation();
    
    // Check if we're on marketing templates page
    const isMarketingTemplatesActive = location.pathname.includes('/marketing-templates');

    useEffect(() => {
        const fetchData = async () => {
            try {
                setLoading(true);
                const [statsData, packsData, creatorData] = await Promise.all([
                    api.getCreatorStats(),
                    api.getCreatorPacks(),
                    api.getCreatorProfile()
                ]);
                setStats(statsData);
                setPacks(packsData);
                setCreator(creatorData);
            } catch (err: any) {
                setError(err.message || 'Failed to load dashboard data.');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    const StatusBanner = () => {
        if (!creator) return null;
        switch (creator.approval_status) {
            case 'pending':
                return <Alert variant="warning" message="⏳ Your account is pending admin approval. You can create packs, but they won't be public yet." />;
            case 'rejected':
                return <Alert variant="error" message="❌ Your account has been rejected. Please contact support." />;
            case 'approved':
                return <Alert variant="success" message="✅ Account Approved - You can upload prompt packs!" />;
            default:
                return null;
        }
    };
    
    if (loading) return <div className="flex justify-center py-20"><Spinner text="Loading Dashboard..." /></div>;
    if (error) return <Alert variant="error" message={error} />;
    
    return (
        <div className="space-y-8">
            <StatusBanner />

            <section>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    <Card>
                        <div className="flex items-center gap-4">
                            <Icons.Pack className="h-8 w-8 text-primary-cyan" />
                            <div>
                                <p className="text-gray-400">Total Prompt Packs</p>
                                <p className="text-2xl font-bold">{stats?.total_packs ?? 0}</p>
                            </div>
                        </div>
                    </Card>
                    <Card>
                        <div className="flex items-center gap-4">
                            <Icons.Template className="h-8 w-8 text-primary-cyan" />
                            <div>
                                <p className="text-gray-400">Total Templates</p>
                                <p className="text-2xl font-bold">{stats?.total_templates ?? 0}</p>
                            </div>
                        </div>
                    </Card>
                    <Card>
                        <div className="flex items-center gap-4">
                            <Icons.Usage className="h-8 w-8 text-primary-cyan" />
                            <div>
                                <p className="text-gray-400">Total Usage</p>
                                <p className="text-2xl font-bold">{stats?.total_usage ?? 0}</p>
                            </div>
                        </div>
                    </Card>
                     <Card>
                        <div className="flex items-center gap-4">
                            <Icons.Success className="h-8 w-8 text-green-400" />
                            <div>
                                <p className="text-gray-400">Account Status</p>
                                <p className="text-xl font-bold capitalize text-green-400">{stats?.account_status ?? 'N/A'}</p>
                            </div>
                        </div>
                    </Card>
                </div>
            </section>

            <section>
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-2xl font-bold">My Prompt Packs</h2>
                    <div className="flex gap-3">
                        <Button 
                            variant="outline" 
                            onClick={() => navigate('/creator/marketing-templates')}
                            className={isMarketingTemplatesActive ? 'bg-primary-purple/20 border-primary-purple text-primary-cyan' : ''}
                        >
                            <Icons.Template className="h-5 w-5 mr-2" />
                            Marketing Templates
                        </Button>
                        <Button onClick={() => navigate('/creator/packs/new')} disabled={!creator?.is_approved}>
                            <Icons.Add className="h-5 w-5 mr-2" />
                            Create New Pack
                        </Button>
                    </div>
                </div>
                {packs.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {packs.map(pack => (
                            <Card key={pack.id} className="flex flex-col justify-between">
                                <div>
                                    <h3 className="text-xl font-bold text-white">{pack.name}</h3>
                                    <p className="text-sm text-gray-400 mb-2">{pack.occasion_name}</p>
                                    <div className="flex gap-2 mb-4">
                                        <span className={`px-2 py-1 text-xs rounded-full ${pack.status === 'Active' ? 'bg-green-500/20 text-green-300' : 'bg-yellow-500/20 text-yellow-300'}`}>{pack.status}</span>
                                        <span className="px-2 py-1 text-xs rounded-full bg-primary-purple/30 text-primary-cyan">{pack.template_count} templates</span>
                                    </div>
                                </div>
                                <div className="flex gap-2 mt-4">
                                    <Button variant="primary" className="w-full" onClick={() => navigate(`/packs/${pack.id}`)}>View/Add Templates</Button>
                                </div>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16 border-2 border-dashed border-primary-purple/30 rounded-lg">
                        <Icons.Pack className="mx-auto h-16 w-16 text-gray-600" />
                        <h3 className="mt-4 text-xl font-semibold">No prompt packs yet</h3>
                        <p className="mt-1 text-gray-400">Get started by creating your first pack.</p>
                    </div>
                )}
            </section>
        </div>
    );
};

export default DashboardPage;
