import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Spinner } from '../components/ui/Spinner';
import { Alert } from '../components/ui/Alert';
import { Icons } from '../components/icons';
import { api } from '../services/api';
import { validateImageFile, validateName, validateDescription, validatePrompt, validateJson } from '../utils/validation';
import { getUserFriendlyError, logTechnicalError } from '../utils/errorMapper';

interface ModelMetadata {
    gender?: string;
    race?: string;
    body_type?: string;
    age_range?: string;
}

const AddMarketingTemplatePage: React.FC = () => {
    const navigate = useNavigate();
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [sampleImagePreview, setSampleImagePreview] = useState<string | null>(null);
    const [modelImagePreview, setModelImagePreview] = useState<string | null>(null);

    // Form state
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [businessType, setBusinessType] = useState<'influencers' | 'fashion_models' | 'perfume_ad' | 'accessories'>('influencers');
    const [adType, setAdType] = useState<string>('');
    const [templateType, setTemplateType] = useState<'prompt' | 'image_to_image' | 'direct_video'>('prompt');
    const [generationMethod, setGenerationMethod] = useState<'prompt' | 'image_to_image' | 'direct_video'>('prompt');
    const [basePrompt, setBasePrompt] = useState('');
    const [basePromptError, setBasePromptError] = useState<string | null>(null);
    const [category, setCategory] = useState('');
    const [aspectRatio, setAspectRatio] = useState('1:1');
    const [requiresProductImages, setRequiresProductImages] = useState(true);
    const [maxProductImages, setMaxProductImages] = useState(3);
    const [modelMetadata, setModelMetadata] = useState<ModelMetadata>({});
    const [sampleImageFile, setSampleImageFile] = useState<File | null>(null);
    const [modelImageFile, setModelImageFile] = useState<File | null>(null);

    // Auto-set logic when Ad Type changes (updated per new instructions)
    useEffect(() => {
        if (!adType) return;

        switch (adType) {
            case 'ai_influencer':
            case 'ugc_style':
            case 'fashion_showcase':
                setTemplateType('image_to_image');
                setGenerationMethod('image_to_image');
                setAspectRatio('9:16');
                break;
            case 'unboxing_demo':
                setTemplateType('direct_video');
                setGenerationMethod('direct_video');
                setAspectRatio('16:9');
                break;
            case 'product_promo':
            case 'poster_graphic':
                setTemplateType('prompt');
                setGenerationMethod('prompt');
                setAspectRatio('1:1');
                break;
        }
    }, [adType]);

    // Get example JSON based on template type
    const getExampleJSON = (type: string): string => {
        switch (type) {
            case 'prompt':
                return JSON.stringify({
                    environment: { background: "", setting: "", ambient: "" },
                    lighting: { type: "", quality: "", direction: "" },
                    mood: "",
                    layout: { product_position: "", text_placement: "", composition: "" },
                    typography: { heading_style: "", subheading_style: "", cta_style: "" },
                    color_scheme: { primary: "", secondary: "", text_color: "", background_color: "" },
                    styling: { overall_style: "" }
                }, null, 2);
            case 'image_to_image':
                return JSON.stringify({
                    environment: { background: "", setting: "", ambient: "" },
                    lighting: { type: "", quality: "", direction: "" },
                    mood: "",
                    model_instructions: { posture: "", expression: "", product_interaction: "", action: "", video_script: "" },
                    styling: { clothing_notes: "", overall_style: "" },
                    product_placement: ""
                }, null, 2);
            case 'direct_video':
                return JSON.stringify({
                    environment: { background: "", setting: "", ambient: "" },
                    lighting: { type: "", quality: "" },
                    mood: "",
                    hands_position: "",
                    motion: ""
                }, null, 2);
            default:
                return '{}';
        }
    };

    // Validate JSON when basePrompt changes
    useEffect(() => {
        if (!basePrompt.trim()) {
            setBasePromptError(null);
            return;
        }

        try {
            JSON.parse(basePrompt);
            setBasePromptError(null);
        } catch (err: any) {
            setBasePromptError(err.message || 'Invalid JSON format');
        }
    }, [basePrompt]);

    const handleSampleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Validate file before setting
            const validation = validateImageFile(file);
            if (!validation.valid) {
                setError(validation.error || 'Invalid image file');
                e.target.value = '';
                return;
            }

            setSampleImageFile(file);
            setError(null);
            const reader = new FileReader();
            reader.onloadend = () => {
                setSampleImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    const handleModelImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            // Validate file before setting
            const validation = validateImageFile(file);
            if (!validation.valid) {
                setError(validation.error || 'Invalid image file');
                e.target.value = '';
                return;
            }

            setModelImageFile(file);
            setError(null);
            const reader = new FileReader();
            reader.onloadend = () => {
                setModelImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };

    // Validate base prompt JSON
    const validateBasePrompt = () => {
        if (!basePrompt.trim()) {
            return { valid: false, error: 'Base prompt configuration is required' };
        }

        try {
            const parsed = JSON.parse(basePrompt);
            if (typeof parsed !== 'object' || parsed === null) {
                return { valid: false, error: 'Base prompt must be a valid JSON object' };
            }
            return { valid: true };
        } catch (err: any) {
            return { valid: false, error: err.message || 'Invalid JSON format' };
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);

        // Validate all fields
        const nameValidation = validateName(name, 'Template name');
        if (!nameValidation.valid) {
            setError(nameValidation.error || 'Invalid template name');
            return;
        }

        if (!adType) {
            setError('Ad Type is required');
            return;
        }

        const descriptionValidation = validateDescription(description, 'Description');
        if (!descriptionValidation.valid) {
            setError(descriptionValidation.error || 'Invalid description');
            return;
        }

        const basePromptValidation = validateBasePrompt();
        if (!basePromptValidation.valid) {
            setError(basePromptValidation.error || 'Invalid base prompt configuration');
            return;
        }

        if (!sampleImageFile) {
            setError("Please upload a sample image.");
            return;
        }

        const sampleImageValidation = validateImageFile(sampleImageFile);
        if (!sampleImageValidation.valid) {
            setError(sampleImageValidation.error || 'Invalid sample image file');
            return;
        }

        if (templateType === 'image_to_image' && !modelImageFile) {
            setError("Model image is required for image-to-image template type.");
            return;
        }

        if (modelImageFile) {
            const modelImageValidation = validateImageFile(modelImageFile);
            if (!modelImageValidation.valid) {
                setError(modelImageValidation.error || 'Invalid model image file');
                return;
            }
        }

        if (maxProductImages < 1 || maxProductImages > 5) {
            setError('Max product images must be between 1 and 5');
            return;
        }

        setSubmitting(true);
        try {
            await api.createMarketingTemplate({
                name,
                description,
                business_type: businessType,
                ad_type: adType,
                template_type: templateType,
                generation_method: generationMethod,
                base_prompt: basePrompt,
                category: category || undefined,
                aspect_ratio: aspectRatio,
                requires_product_images: requiresProductImages,
                max_product_images: maxProductImages,
                model_metadata: Object.keys(modelMetadata).length > 0 ? JSON.stringify(modelMetadata) : undefined,
                sample_image: sampleImageFile,
                model_image: modelImageFile || undefined,
            });
            navigate('/creator/marketing-templates');
        } catch (err: any) {
            logTechnicalError(err, 'AddMarketingTemplatePage');
            setError(getUserFriendlyError(err));
        } finally {
            setSubmitting(false);
        }
    };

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
            <Button variant="ghost" onClick={() => navigate('/creator/marketing-templates')} className="mb-6">
                <Icons.Back className="mr-2 h-4 w-4" /> Back to Templates
            </Button>
            <h1 className="text-3xl font-bold mb-8">Create Marketing Ad Template</h1>
            {error && <Alert variant="error" message={error} onClose={() => setError(null)} />}
            <form onSubmit={handleSubmit} className="space-y-6">
                {renderStep(1, "Basic Information", (
                    <div className="space-y-4">
                        <Input 
                            label="Template Name *" 
                            required 
                            value={name} 
                            onChange={e => setName(e.target.value)} 
                            placeholder="e.g., Elegant Perfume Ad, Fashion Model Pose"
                        />
                        <Textarea 
                            label="Description (optional)" 
                            rows={2} 
                            value={description} 
                            onChange={e => setDescription(e.target.value)}
                            placeholder="Brief description of this template..."
                        />
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                Business Type (optional - legacy field)
                            </label>
                            <select
                                value={businessType}
                                onChange={e => setBusinessType(e.target.value as any)}
                                className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                            >
                                <option value="influencers">Influencers</option>
                                <option value="fashion_models">Fashion Models</option>
                                <option value="perfume_ad">Perfume Ad</option>
                                <option value="accessories">Accessories</option>
                            </select>
                            <p className="text-xs text-gray-400 mt-1">Kept for backward compatibility. Ad Type is prioritized.</p>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                Ad Type *
                            </label>
                            <select
                                value={adType}
                                onChange={e => setAdType(e.target.value)}
                                required
                                className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                            >
                                <option value="">Select ad type...</option>
                                <option value="ai_influencer">AI Influencer</option>
                                <option value="product_promo">Product Promo / Showcase</option>
                                <option value="unboxing_demo">Unboxing / Demo Simulation</option>
                                <option value="poster_graphic">Poster / Graphic Ad</option>
                                <option value="ugc_style">UGC-Style Ad</option>
                                <option value="fashion_showcase">Fashion Showcase</option>
                            </select>
                            <p className="text-xs text-gray-400 mt-1">
                                Selecting an ad type will auto-set Template Type, Generation Method, and Aspect Ratio
                            </p>
                        </div>
                        <Input 
                            label="Category (optional)" 
                            value={category} 
                            onChange={e => setCategory(e.target.value)}
                            placeholder="e.g., luxury, casual, professional"
                        />
                    </div>
                ))}

                {renderStep(2, "Generation Settings", (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Template Type *</label>
                            <select
                                value={templateType}
                                onChange={e => setTemplateType(e.target.value as any)}
                                className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                            >
                                <option value="prompt">Prompt-based (text description)</option>
                                <option value="image_to_image">Image-to-Image (uses model images)</option>
                                <option value="direct_video">Direct Video (generates video directly)</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Generation Method *</label>
                            <select
                                value={generationMethod}
                                onChange={e => setGenerationMethod(e.target.value as any)}
                                className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                            >
                                <option value="prompt">Prompt (text-to-image)</option>
                                <option value="image_to_image">Image to Image</option>
                                <option value="direct_video">Direct Video</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">Aspect Ratio *</label>
                            <select
                                value={aspectRatio}
                                onChange={e => setAspectRatio(e.target.value)}
                                className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                            >
                                <option value="1:1">1:1 (Square)</option>
                                <option value="9:16">9:16 (Vertical/Portrait)</option>
                                <option value="16:9">16:9 (Horizontal/Landscape)</option>
                                <option value="4:3">4:3 (Standard)</option>
                                <option value="3:4">3:4 (Portrait Standard)</option>
                            </select>
                        </div>
                    </div>
                ))}

                {renderStep(3, "Base Prompt Configuration *", (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                Base Prompt JSON *
                            </label>
                            <Textarea
                                value={basePrompt}
                                onChange={e => setBasePrompt(e.target.value)}
                                rows={12}
                                placeholder={getExampleJSON(templateType)}
                                className="font-mono text-sm"
                                required
                            />
                            {basePromptError && (
                                <p className="mt-2 text-sm text-red-400">
                                    JSON Error: {basePromptError}
                                </p>
                            )}
                            {!basePromptError && basePrompt.trim() && (
                                <p className="mt-2 text-sm text-green-400">
                                    ✓ Valid JSON format
                                </p>
                            )}
                            <p className="text-xs text-gray-400 mt-2">
                                Enter a valid JSON object. The structure varies by Template Type. See examples above.
                            </p>
                        </div>
                    </div>
                ))}

                {renderStep(4, "Product Image Settings", (
                    <div className="space-y-4">
                        <div className="flex items-center gap-3">
                            <input
                                type="checkbox"
                                id="requiresProductImages"
                                checked={requiresProductImages}
                                onChange={e => setRequiresProductImages(e.target.checked)}
                                className="w-5 h-5 rounded border-primary-purple/50 bg-background text-primary-cyan focus:ring-primary-cyan"
                            />
                            <label htmlFor="requiresProductImages" className="text-sm font-medium text-gray-300">
                                Requires product images from user
                            </label>
                        </div>
                        {requiresProductImages && (
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Max Product Images</label>
                                <Input
                                    type="number"
                                    min="1"
                                    max="5"
                                    value={maxProductImages}
                                    onChange={e => setMaxProductImages(parseInt(e.target.value) || 3)}
                                />
                                <p className="text-xs text-gray-400 mt-1">Must be between 1 and 5</p>
                            </div>
                        )}
                    </div>
                ))}

                {templateType === 'image_to_image' && renderStep(5, "Model Metadata (Optional)", (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Gender</label>
                                <select
                                    value={modelMetadata.gender || ''}
                                    onChange={e => setModelMetadata({ ...modelMetadata, gender: e.target.value || undefined })}
                                    className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                                >
                                    <option value="">Select gender...</option>
                                    <option value="male">Male</option>
                                    <option value="female">Female</option>
                                    <option value="non-binary">Non-binary</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Race/Ethnicity</label>
                                <select
                                    value={modelMetadata.race || ''}
                                    onChange={e => setModelMetadata({ ...modelMetadata, race: e.target.value || undefined })}
                                    className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                                >
                                    <option value="">Select race/ethnicity...</option>
                                    <option value="african">African</option>
                                    <option value="asian">Asian</option>
                                    <option value="caucasian">Caucasian</option>
                                    <option value="hispanic">Hispanic</option>
                                    <option value="middle_eastern">Middle Eastern</option>
                                    <option value="mixed">Mixed</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Body Type</label>
                                <select
                                    value={modelMetadata.body_type || ''}
                                    onChange={e => setModelMetadata({ ...modelMetadata, body_type: e.target.value || undefined })}
                                    className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                                >
                                    <option value="">Select body type...</option>
                                    <option value="slim">Slim</option>
                                    <option value="athletic">Athletic</option>
                                    <option value="average">Average</option>
                                    <option value="curvy">Curvy</option>
                                    <option value="plus_size">Plus Size</option>
                                </select>
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">Age Range</label>
                                <select
                                    value={modelMetadata.age_range || ''}
                                    onChange={e => setModelMetadata({ ...modelMetadata, age_range: e.target.value || undefined })}
                                    className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                                >
                                    <option value="">Select age range...</option>
                                    <option value="18-25">18-25</option>
                                    <option value="26-35">26-35</option>
                                    <option value="36-45">36-45</option>
                                    <option value="46-55">46-55</option>
                                    <option value="55+">55+</option>
                                </select>
                            </div>
                        </div>
                        <p className="text-xs text-gray-400">
                            Optional fields for filtering templates. Recommended for better template organization.
                        </p>
                    </div>
                ))}

                {renderStep(templateType === 'image_to_image' ? 6 : 5, "Images", (
                    <div className="space-y-4">
                        <div>
                            <label className="block text-sm font-medium text-gray-300 mb-2">
                                Sample Image * <span className="text-xs text-gray-400">(Preview/thumbnail image for the template)</span>
                            </label>
                            <input
                                type="file"
                                accept="image/*"
                                onChange={handleSampleImageChange}
                                className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                                required
                            />
                            {sampleImagePreview && (
                                <div className="mt-4">
                                    <img src={sampleImagePreview} alt="Sample preview" className="max-w-full h-48 object-cover rounded-lg" />
                                </div>
                            )}
                        </div>
                        {templateType === 'image_to_image' && (
                            <div>
                                <label className="block text-sm font-medium text-gray-300 mb-2">
                                    Model Image * <span className="text-xs text-gray-400">(Pre-generated model image for image-to-image generation)</span>
                                </label>
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleModelImageChange}
                                    className="w-full bg-background border border-primary-purple/50 rounded-lg p-3 text-white focus:ring-2 focus:ring-primary-cyan focus:border-primary-cyan"
                                    required
                                />
                                {modelImagePreview && (
                                    <div className="mt-4">
                                        <img src={modelImagePreview} alt="Model preview" className="max-w-full h-48 object-cover rounded-lg" />
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                ))}

                <div className="flex gap-4">
                    <Button type="submit" disabled={submitting} className="flex-1">
                        {submitting ? (
                            <>
                                <Spinner text="" className="h-4 w-4 mr-2" />
                                Creating Template...
                            </>
                        ) : (
                            <>
                                <Icons.Add className="h-5 w-5 mr-2" />
                                Create Template
                            </>
                        )}
                    </Button>
                    <Button type="button" variant="outline" onClick={() => navigate('/creator/marketing-templates')}>
                        Cancel
                    </Button>
                </div>
            </form>
        </div>
    );
};

export default AddMarketingTemplatePage;


