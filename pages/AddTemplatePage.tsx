
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Spinner } from '../components/ui/Spinner';
import { Alert } from '../components/ui/Alert';
import { Icons } from '../components/icons';
import { api } from '../services/api';
import type { PromptPack, TemplateCategory } from '../types';
import { validateImageFile, validateName, validateDescription, validatePrompt, validateJson } from '../utils/validation';
import { getUserFriendlyError, logTechnicalError } from '../utils/errorMapper';

const AddTemplatePage: React.FC = () => {
    const { packId } = useParams<{ packId: string }>();
    const navigate = useNavigate();

    const [pack, setPack] = useState<PromptPack | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);

    // Form state
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [basePrompt, setBasePrompt] = useState('');
    const [props, setProps] = useState('');
    const [category, setCategory] = useState<TemplateCategory>('Pack');
    const [imageFile, setImageFile] = useState<File | null>(null);

    useEffect(() => {
        const fetchPack = async () => {
            if (!packId) {
                setError("Pack ID is missing.");
                setLoading(false);
                return;
            }
            try {
                const packData = await api.getPackDetails(packId);
                setPack(packData);
            } catch (err) {
                setError('Failed to load pack data.');
            } finally {
                setLoading(false);
            }
        };
        fetchPack();
    }, [packId]);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Validate file before setting
            const validation = validateImageFile(file);
            if (!validation.valid) {
                setError(validation.error || 'Invalid image file');
                // Clear file input
                e.target.value = '';
                return;
            }

            setImageFile(file);
            setError(null); // Clear any previous errors
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };
    
    const validatePropsJson = () => {
      if (!props.trim()) return { valid: true };
      const validation = validateJson(props, 'Props');
      if (!validation.valid) {
        return { valid: false, error: validation.error };
      }
      
      // Additional check: must be an array
      if (!Array.isArray(validation.parsed)) {
        return { valid: false, error: 'Props must be a JSON array' };
      }
      
      return { valid: true };
    };

    const handleSubmit = async (e?: React.FormEvent) => {
        if (e) {
        e.preventDefault();
        }
        
        console.log('=== FORM SUBMISSION TRIGGERED ===');
        console.log('Event:', e);
        console.log('Form state:', { 
            name, 
            basePrompt, 
            category, 
            imageFile: !!imageFile, 
            packId,
            submitting,
            pack: !!pack
        });
        
        setError(null);

        if (import.meta.env.DEV) {
            console.log('Form submission started', { name, basePrompt, category, imageFile: !!imageFile, packId });
        }

        // Validate all fields
        const nameValidation = validateName(name, 'Template name');
        if (!nameValidation.valid) {
            setError(nameValidation.error || 'Invalid template name');
            if (import.meta.env.DEV) {
                console.log('Validation failed: name', nameValidation);
            }
            return;
        }

        const descriptionValidation = validateDescription(description, 'Description');
        if (!descriptionValidation.valid) {
            setError(descriptionValidation.error || 'Invalid description');
            if (import.meta.env.DEV) {
                console.log('Validation failed: description', descriptionValidation);
            }
            return;
        }

        const promptValidation = validatePrompt(basePrompt);
        if (!promptValidation.valid) {
            setError(promptValidation.error || 'Invalid prompt');
            if (import.meta.env.DEV) {
                console.log('Validation failed: prompt', promptValidation);
            }
            return;
        }

        const propsValidation = validatePropsJson();
        if (!propsValidation.valid) {
            setError(propsValidation.error || 'Invalid props format');
            if (import.meta.env.DEV) {
                console.log('Validation failed: props', propsValidation);
            }
            return;
        }

        if (!imageFile) {
            setError("Please upload an image.");
            if (import.meta.env.DEV) {
                console.log('Validation failed: no image file');
            }
            return;
        }

        const imageValidation = validateImageFile(imageFile);
        if (!imageValidation.valid) {
            setError(imageValidation.error || 'Invalid image file');
            if (import.meta.env.DEV) {
                console.log('Validation failed: image', imageValidation);
            }
            return;
        }

        if (!packId) {
            setError("Pack ID is missing.");
            if (import.meta.env.DEV) {
                console.log('Validation failed: no packId');
            }
            return;
        }

        if (!pack) {
            setError("Pack data is missing.");
            if (import.meta.env.DEV) {
                console.log('Validation failed: no pack data');
            }
            return;
        }

        setSubmitting(true);
        try {
            if (import.meta.env.DEV) {
                console.log('Creating template...', {
                    prompt_pack_id: packId,
                    name,
                    description,
                    base_prompt: basePrompt,
                    props: props || '[]',
                    category,
                    gender: pack.gender,
                });
            }
            
            await api.createTemplate({
                prompt_pack_id: packId,
                name,
                description,
                base_prompt: basePrompt,
                props: props || '[]',
                category,
                gender: pack.gender,
                image: imageFile,
            });
            
            if (import.meta.env.DEV) {
                console.log('Template created successfully, navigating...');
            }
            navigate(`/creator/packs/${packId}`);
        } catch (err: any) {
            logTechnicalError(err, 'AddTemplatePage');
            const errorMessage = getUserFriendlyError(err);
            setError(errorMessage);
            if (import.meta.env.DEV) {
                console.error('Template creation failed:', err);
                console.error('Error message:', errorMessage);
            }
        } finally {
            setSubmitting(false);
        }
    };

    if (loading) return <Spinner text="Loading..." />;
    if (!pack) return <Alert variant="error" message="Pack not found." />;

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
            <Button variant="ghost" onClick={() => navigate(`/creator/packs/${packId}`)} className="mb-6">
                <Icons.Back className="mr-2 h-4 w-4" /> Back to Pack Details
            </Button>
            <h1 className="text-3xl font-bold mb-2">Add Template to Pack</h1>
            <h2 className="text-xl text-primary-cyan mb-8">{pack.name}</h2>
            {error && <Alert variant="error" message={error} onClose={() => setError(null)} />}
            <form onSubmit={handleSubmit} className="space-y-6">
                
                 {renderStep(1, "Context", (
                     <div className="grid grid-cols-2 gap-4">
                        <Input label="Occasion" value={pack.occasion_name} disabled />
                        <Input label="Gender" value={pack.gender} disabled />
                     </div>
                 ))}

                {renderStep(2, "Template Details", (
                    <div className="space-y-4">
                        <Input 
                            label="Template Name" 
                            required 
                            value={name} 
                            onChange={e => setName(e.target.value)}
                            placeholder="e.g., Vintage Birthday Photoshoot"
                        />
                        <Textarea 
                            label="Description (optional)" 
                            rows={2} 
                            value={description} 
                            onChange={e => setDescription(e.target.value)}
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
                                                        const fileInput = document.getElementById('file-upload') as HTMLInputElement;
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
                                                <label htmlFor="file-upload" className="relative cursor-pointer bg-primary-purple/20 hover:bg-primary-purple/30 rounded-md px-4 py-2 font-medium text-primary-cyan hover:text-primary-cyan/80 transition-colors">
                                                    <span className="flex items-center gap-2">
                                                        <Icons.Upload className="h-4 w-4" />
                                                        Upload Sample Image
                                                    </span>
                                                    <input 
                                                        id="file-upload" 
                                                        name="file-upload" 
                                                        type="file" 
                                                        className="sr-only" 
                                                        accept="image/jpeg,image/jpg,image/png,image/webp" 
                                                        onChange={handleImageChange} 
                                                        required 
                                                    />
                                                </label>
                                                <p className="mt-2 text-xs text-gray-500">or drag and drop image here</p>
                                            </div>
                                        </>
                                    )}
                                    {!imagePreview && (
                                        <p className="text-xs text-gray-500">PNG, JPG, WEBP up to 10MB</p>
                                    )}
                                </div>
                            </div>
                            {!imageFile && (
                                <p className="mt-1 text-xs text-red-400">Sample image is required</p>
                            )}
                        </div>
                    </div>
                ))}
                
                <div className="flex justify-end gap-4 pt-4">
                    {/* Debug info in dev mode */}
                    {import.meta.env.DEV && (
                        <div className="flex-1 text-xs text-gray-400 space-y-1">
                            <div>Name: {name.trim() ? '✓' : '✗'}</div>
                            <div>Prompt: {basePrompt.trim() ? '✓' : '✗'}</div>
                            <div>Image: {imageFile ? '✓' : '✗'}</div>
                            <div>Disabled: {submitting || !name.trim() || !basePrompt.trim() || !imageFile ? 'YES' : 'NO'}</div>
                        </div>
                    )}
                    <Button 
                        type="button"
                        size="lg" 
                        isLoading={submitting} 
                        onClick={async (e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            
                            console.log('=== BUTTON CLICKED (Direct Handler) ===');
                            console.log('Button state:', {
                                submitting,
                                name: name.trim(),
                                nameLength: name.trim().length,
                                basePrompt: basePrompt.trim(),
                                basePromptLength: basePrompt.trim().length,
                                imageFile: !!imageFile,
                                imageFileName: imageFile?.name,
                                disabled: submitting || !name.trim() || !basePrompt.trim() || !imageFile
                            });
                            
                            // Check if button should be disabled
                            if (submitting) {
                                console.log('Already submitting, ignoring click');
                                return;
                            }
                            
                            if (!name.trim()) {
                                console.log('Missing name');
                                setError('Template name is required');
                                return;
                            }
                            
                            if (!basePrompt.trim()) {
                                console.log('Missing prompt');
                                setError('Main AI Prompt is required');
                                return;
                            }
                            
                            if (!imageFile) {
                                console.log('Missing image');
                                setError('Sample image is required');
                                return;
                            }
                            
                            // All validations passed, call handleSubmit
                            console.log('All validations passed, calling handleSubmit...');
                            await handleSubmit();
                        }}
                    >
                        {submitting ? 'Saving...' : 'Save Template'}
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default AddTemplatePage;
