
import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Spinner } from '../components/ui/Spinner';
import { Alert } from '../components/ui/Alert';
import { Icons } from '../components/icons';
import { api } from '../services/api';
import type { Occasion, Gender, TemplateCategory, PromptPack } from '../types';

const CreatePackPage: React.FC = () => {
    const navigate = useNavigate();
    const [occasions, setOccasions] = useState<Occasion[]>([]);
    const [packs, setPacks] = useState<PromptPack[]>([]);
    
    // Pack selection/creation state
    const [packMode, setPackMode] = useState<'select' | 'create'>('select');
    const [selectedPackId, setSelectedPackId] = useState<string>('');
    const [selectedOccasion, setSelectedOccasion] = useState<string>('');
    const [newOccasion, setNewOccasion] = useState<string>('');
    const [gender, setGender] = useState<Gender | ''>('');
    const [packName, setPackName] = useState<string>('');
    const [packDescription, setPackDescription] = useState<string>('');
    const [selectedPack, setSelectedPack] = useState<PromptPack | null>(null);
    const [creatingPack, setCreatingPack] = useState(false);
    
    // Template fields
    const [templateName, setTemplateName] = useState<string>('');
    const [templateDescription, setTemplateDescription] = useState<string>('');
    const [basePrompt, setBasePrompt] = useState<string>('');
    const [props, setProps] = useState<string>('');
    const [category, setCategory] = useState<TemplateCategory>('Pack');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchData = async () => {
            try {
                const [occasionsData, packsData] = await Promise.all([
                    api.getOccasions(),
                    api.getCreatorPacks()
                ]);
                setOccasions(occasionsData);
                setPacks(packsData);
            } catch (err) {
                setError('Failed to load data.');
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, []);

    // Update selected pack when packId changes
    useEffect(() => {
        if (selectedPackId) {
            const pack = packs.find(p => p.id === selectedPackId);
            if (pack) {
                setSelectedPack(pack);
            }
        } else {
            setSelectedPack(null);
        }
    }, [selectedPackId, packs]);

    const handleCreateOccasion = async () => {
        if (!newOccasion.trim()) return;
        try {
            const created = await api.createOccasion(newOccasion);
            setOccasions([...occasions, created]);
            setSelectedOccasion(created.id);
            setNewOccasion('');
        } catch (err) {
            setError('Failed to create new occasion.');
        }
    };

    const handleCreatePack = async () => {
        if (!selectedOccasion) {
            setError('Please select or create an occasion.');
            return;
        }
        if (!gender) {
            setError('Please select a gender.');
            return;
        }
        if (!packName.trim()) {
            setError('Please enter a pack name.');
            return;
        }

        setCreatingPack(true);
        setError(null);
        try {
            const newPack = await api.createPack({
                occasion_id: selectedOccasion,
                gender: gender as Gender,
                name: packName.trim(),
                description: packDescription.trim() || undefined,
            });
            setPacks([...packs, newPack]);
            setSelectedPackId(newPack.id);
            setSelectedPack(newPack);
            setPackMode('select');
            // Reset form
            setPackName('');
            setPackDescription('');
            setSelectedOccasion('');
            setGender('');
        } catch (err: any) {
            setError(err.message || 'Failed to create pack.');
        } finally {
            setCreatingPack(false);
        }
    };

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            setImageFile(file);
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const validatePropsJson = () => {
        if (!props.trim()) return true;
        try {
            const parsed = JSON.parse(props);
            return Array.isArray(parsed);
        } catch (e) {
            return false;
        }
    };

    const handleSubmitTemplate = async (e: React.FormEvent) => {
        e.preventDefault();
        
        // Validate context filters
        if (!selectedOccasion) {
            setError('Please select or create an occasion.');
            return;
        }
        if (!gender) {
            setError('Please select a gender.');
            return;
        }
        
        // Validate pack is selected or can be created
        let packId = selectedPackId;
        
        // If no pack selected but we have occasion and gender, create pack automatically
        if (!packId && selectedOccasion && gender && packName.trim()) {
            setSubmitting(true);
            try {
                const newPack = await api.createPack({
                    occasion_id: selectedOccasion,
                    gender: gender as Gender,
                    name: packName.trim(),
                    description: packDescription.trim() || undefined,
                });
                packId = newPack.id;
                setPacks([...packs, newPack]);
                setSelectedPackId(packId);
            } catch (err: any) {
                setError(err.message || 'Failed to create pack.');
                setSubmitting(false);
                return;
            }
        }
        
        if (!packId) {
            setError('Please select a pack or create a new one.');
            return;
        }
        
        // Validate template fields
        if (!templateName.trim()) {
            setError('Please enter a template name.');
            return;
        }
        if (!basePrompt.trim()) {
            setError('Please enter the main AI prompt.');
            return;
        }
        if (!imageFile) {
            setError('Please upload a sample image.');
            return;
        }
        if (!validatePropsJson()) {
            setError('Props must be a valid JSON array. Leave empty if not needed.');
            return;
        }
        
        setError(null);
        setSubmitting(true);
        try {
            await api.createTemplate({
                prompt_pack_id: packId,
                name: templateName.trim(),
                description: templateDescription.trim() || undefined,
                base_prompt: basePrompt.trim(),
                props: props.trim() || '[]',
                category,
                gender: gender as Gender,
                image: imageFile,
            });
            
            navigate(`/creator/packs/${packId}`);
        } catch (err: any) {
            console.error('Template creation error:', err);
            setError(err.message || 'Failed to create template. Please check all fields and try again.');
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <Spinner text="Loading form..." />;

    const renderStep = (step: number, title: string, children: React.ReactNode) => (
        <div className="bg-primary-purple/10 border border-primary-purple/30 rounded-lg p-6">
            <h3 className="text-lg font-semibold text-primary-cyan mb-4 flex items-center">
                <span className="flex items-center justify-center h-8 w-8 rounded-full bg-primary-cyan text-background font-bold mr-3">{step}</span>
                {title}
            </h3>
            {children}
        </div>
    );

    return (
        <div className="max-w-4xl mx-auto">
            <Button variant="ghost" onClick={() => navigate('/creator/dashboard')} className="mb-6">
                <Icons.Back className="mr-2 h-4 w-4" /> Back to Dashboard
            </Button>
            <h1 className="text-3xl font-bold mb-8">Add Template to Pack</h1>
            {error && <Alert variant="error" message={error} onClose={() => setError(null)} />}
            
            <form onSubmit={handleSubmitTemplate} className="space-y-6">
                {/* Step 1: Context (Occasion & Gender) - Filters */}
                {renderStep(1, "Context", (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Select Existing Occasion</label>
                            <select
                                value={selectedOccasion}
                                onChange={(e) => setSelectedOccasion(e.target.value)}
                                className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                                disabled={newOccasion.length > 0}
                            >
                                <option value="">Select an Occasion...</option>
                                {occasions.map(o => <option key={o.id} value={o.id}>{o.name}</option>)}
                            </select>
                        </div>
                        <div className="flex items-center">
                            <div className="flex-grow border-t border-gray-600"></div>
                            <span className="px-3 text-gray-400">OR</span>
                            <div className="flex-grow border-t border-gray-600"></div>
                        </div>
                        <div className="flex gap-2">
                            <Input
                                placeholder="Enter new occasion name..."
                                value={newOccasion}
                                onChange={(e) => { setNewOccasion(e.target.value); setSelectedOccasion(''); }}
                            />
                            <Button 
                                type="button" 
                                onClick={handleCreateOccasion} 
                                disabled={!newOccasion.trim()}
                                isLoading={false}
                            >
                                Create
                            </Button>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Gender</label>
                            <div className="flex gap-2 rounded-lg bg-background p-1">
                                {(['Male', 'Female'] as const).map(g => (
                                    <button
                                        key={g}
                                        type="button"
                                        onClick={() => setGender(g)}
                                        className={`w-full p-3 rounded-md text-center font-semibold transition-colors ${gender === g ? 'bg-primary-purple text-white' : 'hover:bg-primary-purple/20'}`}
                                    >
                                        {g}
                                    </button>
                                ))}
                            </div>
                        </div>
                    </div>
                ))}

                {/* Step 2: Prompt Pack (Select or Create) - Filter */}
                {renderStep(2, "Prompt Pack", (
                    <div className="space-y-4">
                        {packMode === 'select' ? (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Select Existing Pack</label>
                                    <select
                                        value={selectedPackId}
                                        onChange={(e) => {
                                            setSelectedPackId(e.target.value);
                                            const pack = packs.find(p => p.id === e.target.value);
                                            if (pack) {
                                                setSelectedPack(pack);
                                                setSelectedOccasion(pack.occasion_id);
                                                setGender(pack.gender as Gender);
                                            }
                                        }}
                                        className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                                    >
                                        <option value="">Select a Prompt Pack...</option>
                                        {packs
                                            .filter(p => {
                                                // Filter by occasion if selected
                                                if (selectedOccasion && p.occasion_id !== selectedOccasion) return false;
                                                // Filter by gender if selected
                                                if (gender && p.gender.toLowerCase() !== gender.toLowerCase()) return false;
                                                return true;
                                            })
                                            .map(pack => (
                                                <option key={pack.id} value={pack.id}>
                                                    {pack.name} - {pack.occasion_name} ({pack.gender})
                                                </option>
                                            ))}
                                    </select>
                                </div>
                                <div className="flex items-center">
                                    <div className="flex-grow border-t border-gray-600"></div>
                                    <span className="px-3 text-gray-400">OR</span>
                                    <div className="flex-grow border-t border-gray-600"></div>
                                </div>
                                <Button
                                    type="button"
                                    variant="secondary"
                                    onClick={() => {
                                        setPackMode('create');
                                        setSelectedPackId('');
                                        setSelectedPack(null);
                                    }}
                                >
                                    Create New Pack
                                </Button>
                            </>
                        ) : (
                            <>
                                <div>
                                    <label className="block text-sm font-medium text-gray-300 mb-2">Enter new pack name...</label>
                                    <div className="flex gap-2">
                                        <Input
                                            placeholder="Enter new pack name..."
                                            value={packName}
                                            onChange={(e) => setPackName(e.target.value)}
                                        />
                                        <Button 
                                            type="button" 
                                            onClick={handleCreatePack} 
                                            isLoading={creatingPack}
                                            disabled={creatingPack || !selectedOccasion || !gender || !packName.trim()}
                                        >
                                            {creatingPack ? 'Creating...' : 'Create'}
                                        </Button>
                                    </div>
                                    {packDescription && (
                                        <Textarea 
                                            label="Pack Description (optional)" 
                                            rows={2}
                                            placeholder="Describe this prompt pack..."
                                            value={packDescription}
                                            onChange={(e) => setPackDescription(e.target.value)}
                                            className="mt-4"
                                        />
                                    )}
                                </div>
                                <Button
                                    type="button"
                                    variant="ghost"
                                    onClick={() => {
                                        setPackMode('select');
                                        setPackName('');
                                        setPackDescription('');
                                    }}
                                >
                                    Cancel
                                </Button>
                            </>
                        )}
                    </div>
                ))}

                {/* Step 3: Template Details (The actual prompt content) */}
                {renderStep(3, "Template Details", (
                    <div className="space-y-4">
                        <Input 
                            label="Template Name" 
                            required 
                            value={templateName} 
                            onChange={e => setTemplateName(e.target.value)}
                            placeholder="e.g., Vintage Birthday Photoshoot"
                        />
                        <Textarea 
                            label="Description (optional)" 
                            rows={2} 
                            value={templateDescription} 
                            onChange={e => setTemplateDescription(e.target.value)}
                            placeholder="Describe this template..."
                        />
                        <Textarea 
                            label="Main AI Prompt" 
                            required 
                            rows={4} 
                            placeholder="e.g., A photo of a person smiling..." 
                            value={basePrompt} 
                            onChange={e => setBasePrompt(e.target.value)}
                        />
                        <Textarea 
                            label="Props (optional JSON format)" 
                            rows={3} 
                            placeholder='[{"name": "hat", "options": ["red", "blue"]}]' 
                            value={props} 
                            onChange={e => setProps(e.target.value)} 
                            className="font-mono text-sm"
                        />
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Category</label>
                            <div className="flex gap-2 rounded-lg bg-background p-1">
                                {(['Pack', 'Trending'] as const).map(c => (
                                    <button
                                        key={c}
                                        type="button"
                                        onClick={() => setCategory(c)}
                                        className={`w-full p-3 rounded-md text-center font-semibold transition-colors ${category === c ? 'bg-primary-purple text-white' : 'hover:bg-primary-purple/20'}`}
                                    >
                                        {c}
                                    </button>
                                ))}
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                Sample Image <span className="text-red-400">*</span>
                            </label>
                            <div className="mt-1 flex justify-center px-6 pt-5 pb-6 border-2 border-primary-purple/50 border-dashed rounded-md hover:border-primary-cyan transition-colors">
                                <div className="space-y-3 text-center w-full">
                                    {imagePreview ? (
                                        <div className="space-y-2">
                                            <img 
                                                src={imagePreview} 
                                                alt="Preview" 
                                                className="mx-auto h-48 w-48 object-cover rounded-lg border-2 border-primary-purple/30 shadow-lg"
                                            />
                                            <div className="flex items-center justify-center gap-2">
                                                <Button
                                                    type="button"
                                                    variant="outline"
                                                    size="sm"
                                                    onClick={() => {
                                                        setImagePreview(null);
                                                        setImageFile(null);
                                                        const fileInput = document.getElementById('template-file-upload') as HTMLInputElement;
                                                        if (fileInput) fileInput.value = '';
                                                    }}
                                                >
                                                    <Icons.Close className="h-4 w-4 mr-1" />
                                                    Remove
                                                </Button>
                                            </div>
                                        </div>
                                    ) : (
                                        <>
                                            <Icons.Upload className="mx-auto h-16 w-16 text-gray-400" />
                                            <div className="flex flex-col items-center text-sm text-gray-400">
                                                <label htmlFor="template-file-upload" className="relative cursor-pointer bg-primary-purple/20 hover:bg-primary-purple/30 rounded-md px-4 py-2 font-medium text-primary-cyan hover:text-primary-cyan/80 transition-colors">
                                                    <span className="flex items-center gap-2">
                                                        <Icons.Upload className="h-4 w-4" />
                                                        Upload Sample Image
                                                    </span>
                                                    <input 
                                                        id="template-file-upload" 
                                                        name="template-file-upload" 
                                                        type="file" 
                                                        className="sr-only" 
                                                        accept="image/*" 
                                                        onChange={handleImageChange} 
                                                        required 
                                                    />
                                                </label>
                                                <p className="mt-2 text-xs text-gray-500">or drag and drop image here</p>
                                            </div>
                                        </>
                                    )}
                                    {!imagePreview && (
                                        <p className="text-xs text-gray-500">PNG, JPG, WEBP up to 5MB</p>
                                    )}
                                </div>
                            </div>
                            {!imageFile && (
                                <p className="mt-1 text-xs text-red-400">Sample image is required</p>
                            )}
                        </div>
                    </div>
                ))}

                <div className="flex justify-end pt-4">
                    <Button type="submit" size="lg" isLoading={submitting} disabled={submitting}>
                        Save Template
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default CreatePackPage;
