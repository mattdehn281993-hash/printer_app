import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { Alert } from '../components/ui/Alert';
import { Icons } from '../components/icons';
import { api } from '../services/api';
import type { MarketingAdTemplate } from '../types';

const MarketingTemplatesPage: React.FC = () => {
    const navigate = useNavigate();
    const [templates, setTemplates] = useState<MarketingAdTemplate[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [deletingId, setDeletingId] = useState<string | null>(null);

    useEffect(() => {
        fetchTemplates();
    }, []);

    const fetchTemplates = async () => {
        try {
            setLoading(true);
            setError(null);
            const data = await api.getMarketingTemplates();
            setTemplates(data);
        } catch (err: any) {
            setError(err.message || 'Failed to load marketing templates.');
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async (templateId: string) => {
        if (!confirm('Are you sure you want to delete this template? This action cannot be undone.')) {
            return;
        }

        try {
            setDeletingId(templateId);
            await api.deleteMarketingTemplate(templateId);
            setTemplates(templates.filter(t => t.id !== templateId));
        } catch (err: any) {
            setError(err.message || 'Failed to delete template.');
        } finally {
            setDeletingId(null);
        }
    };

    if (loading) return <div className="flex justify-center py-20"><Spinner text="Loading Templates..." /></div>;
    if (error) return <Alert variant="error" message={error} onClose={() => setError(null)} />;

    return (
        <div className="space-y-8">
            <Button variant="ghost" onClick={() => navigate('/creator/dashboard')} className="mb-4">
                <Icons.Back className="mr-2 h-4 w-4" /> Back to Dashboard
            </Button>
            
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold mb-2">Marketing Ad Templates</h1>
                    <p className="text-gray-400">Manage your marketing ad templates for AI generation</p>
                </div>
                <Button onClick={() => navigate('/creator/marketing-templates/new')}>
                    <Icons.Add className="h-5 w-5 mr-2" />
                    Create New Template
                </Button>
            </div>

            {templates.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {templates.map(template => (
                        <Card key={template.id} className="flex flex-col">
                            <div className="relative mb-4">
                                <img
                                    src={template.sample_image_url}
                                    alt={template.name}
                                    className="w-full h-48 object-cover rounded-lg"
                                />
                                <div className="absolute top-2 right-2">
                                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                                        template.is_active 
                                            ? 'bg-green-500/20 text-green-300' 
                                            : 'bg-yellow-500/20 text-yellow-300'
                                    }`}>
                                        {template.is_active ? 'Active' : 'Pending Approval'}
                                    </span>
                                </div>
                            </div>
                            <div className="flex-1">
                                <h3 className="text-xl font-bold text-white mb-2">{template.name}</h3>
                                {template.description && (
                                    <p className="text-sm text-gray-400 mb-3 line-clamp-2">{template.description}</p>
                                )}
                                <div className="flex flex-wrap gap-2 mb-3">
                                    <span className="px-2 py-1 text-xs rounded-full bg-primary-purple/30 text-primary-cyan capitalize">
                                        {template.business_type}
                                    </span>
                                    {template.ad_type && (
                                        <span className="px-2 py-1 text-xs rounded-full bg-primary-purple/30 text-primary-cyan">
                                            {template.ad_type.replace('_', ' ')}
                                        </span>
                                    )}
                                    {template.template_type && (
                                        <span className="px-2 py-1 text-xs rounded-full bg-primary-purple/30 text-primary-cyan">
                                            {template.template_type}
                                        </span>
                                    )}
                                </div>
                                <div className="text-xs text-gray-500">
                                    Created: {new Date(template.created_at).toLocaleDateString()}
                                </div>
                            </div>
                            <div className="flex gap-2 mt-4">
                                <Button
                                    variant="outline"
                                    className="flex-1"
                                    onClick={() => navigate(`/creator/marketing-templates/${template.id}/edit`)}
                                >
                                    Edit
                                </Button>
                                <Button
                                    variant="outline"
                                    className="flex-1 border-red-600 text-red-600 hover:bg-red-600 hover:text-white"
                                    onClick={() => handleDelete(template.id)}
                                    disabled={deletingId === template.id}
                                >
                                    {deletingId === template.id ? (
                                        <Spinner text="" className="h-4 w-4" />
                                    ) : (
                                        'Delete'
                                    )}
                                </Button>
                            </div>
                        </Card>
                    ))}
                </div>
            ) : (
                <div className="text-center py-16 border-2 border-dashed border-primary-purple/30 rounded-lg">
                    <Icons.Template className="mx-auto h-16 w-16 text-gray-600" />
                    <h3 className="mt-4 text-xl font-semibold">No marketing templates yet</h3>
                    <p className="mt-1 text-gray-400">Get started by creating your first marketing ad template.</p>
                </div>
            )}
        </div>
    );
};

export default MarketingTemplatesPage;

