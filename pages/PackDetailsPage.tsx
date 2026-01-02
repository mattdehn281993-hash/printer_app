
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { Card } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Spinner } from '../components/ui/Spinner';
import { Icons } from '../components/icons';
import { Alert } from '../components/ui/Alert';
import { api } from '../services/api';
import type { PromptPack, Template } from '../types';

const PackDetailsPage: React.FC = () => {
    const { packId } = useParams<{ packId: string }>();
    const navigate = useNavigate();
    const [pack, setPack] = useState<PromptPack | null>(null);
    const [templates, setTemplates] = useState<Template[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            if (!packId) {
                setError("Pack ID is missing.");
                setLoading(false);
                return;
            }
            try {
                setLoading(true);
                const [packData, templatesData] = await Promise.all([
                    api.getPackDetails(packId),
                    api.getPackTemplates(packId),
                ]);
                setPack(packData);
                setTemplates(templatesData);
            } catch (err: any) {
                setError(err.message || 'Failed to load pack details.');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [packId]);

    const handleDeleteTemplate = async (templateId: string) => {
        if (window.confirm('Are you sure you want to delete this template?')) {
            try {
                await api.deleteTemplate(templateId);
                setTemplates(templates.filter(t => t.id !== templateId));
            } catch (err: any) {
                setError(err.message || "Failed to delete template.");
            }
        }
    };

    if (loading) return <div className="flex justify-center py-20"><Spinner text="Loading Pack Details..." /></div>;
    if (error) return <Alert variant="error" message={error} />;
    if (!pack) return <Alert variant="warning" message="Pack not found." />;

    return (
        <div>
            <Button variant="ghost" onClick={() => navigate('/dashboard')} className="mb-6">
                <Icons.Back className="mr-2 h-4 w-4" /> Back to Dashboard
            </Button>
            
            <header className="mb-8 p-6 bg-primary-purple/10 rounded-lg">
                <div className="flex flex-col md:flex-row justify-between md:items-center">
                    <div>
                        <h1 className="text-4xl font-bold">{pack.name}</h1>
                        <div className="flex items-center gap-2 mt-2">
                           <span className="px-2 py-1 text-sm rounded-full bg-primary-cyan/20 text-primary-cyan">{pack.occasion_name}</span>
                           <span className="px-2 py-1 text-sm rounded-full bg-primary-purple/30 text-white">{pack.gender}</span>
                        </div>
                    </div>
                     <Button onClick={() => navigate(`/packs/${pack.id}/templates/new`)} className="mt-4 md:mt-0">
                        <Icons.Add className="mr-2 h-5 w-5" />
                        Add New Template
                    </Button>
                </div>
                {pack.description && <p className="text-gray-400 mt-4 max-w-2xl">{pack.description}</p>}
            </header>

            <section>
                <h2 className="text-2xl font-bold mb-6">Templates in this Pack</h2>
                {templates.length > 0 ? (
                    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                        {templates.map(template => (
                            <Card key={template.id} className="p-0 overflow-hidden">
                                <img src={template.sample_image_url} alt={template.name} className="w-full h-48 object-cover"/>
                                <div className="p-4">
                                    <h3 className="font-bold truncate">{template.name}</h3>
                                    <div className="flex justify-between items-center mt-2">
                                        <span className={`text-xs px-2 py-1 rounded-full ${template.category === 'Trending' ? 'bg-yellow-500/20 text-yellow-300' : 'bg-blue-500/20 text-blue-300'}`}>{template.category}</span>
                                        <div className="flex gap-1">
                                            <Button variant="ghost" size="sm" onClick={() => alert('Edit not implemented yet.')}>Edit</Button>
                                            <Button variant="ghost" size="sm" className="text-red-400 hover:bg-red-500/20 hover:text-red-300" onClick={() => handleDeleteTemplate(template.id)}>Delete</Button>
                                        </div>
                                    </div>
                                </div>
                            </Card>
                        ))}
                    </div>
                ) : (
                    <div className="text-center py-16 border-2 border-dashed border-primary-purple/30 rounded-lg">
                        <Icons.Template className="mx-auto h-16 w-16 text-gray-600" />
                        <h3 className="mt-4 text-xl font-semibold">No templates in this pack yet</h3>
                        <p className="mt-1 text-gray-400">Add your first template to get started.</p>
                        <Button className="mt-6" onClick={() => navigate(`/packs/${pack.id}/templates/new`)}>
                            <Icons.Add className="h-5 w-5 mr-2" />
                            Add Template
                        </Button>
                    </div>
                )}
            </section>
        </div>
    );
};

export default PackDetailsPage;
