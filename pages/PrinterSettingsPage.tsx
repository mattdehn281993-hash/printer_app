import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Spinner } from '../components/ui/Spinner';
import { Alert } from '../components/ui/Alert';
import { Icons } from '../components/icons';
import { api } from '../services/api';
import type { PrinterSettings } from '../types';

const TagInput: React.FC<{ title: string; tags: string[]; onTagsChange: (tags: string[]) => void; }> = ({ title, tags, onTagsChange }) => {
    const [inputValue, setInputValue] = useState('');
    const addTag = () => {
        if (inputValue.trim() && !tags.includes(inputValue.trim())) {
            onTagsChange([...tags, inputValue.trim()]);
            setInputValue('');
        }
    };
    const removeTag = (tagToRemove: string) => {
        onTagsChange(tags.filter(tag => tag !== tagToRemove));
    };

    return (
        <div>
            <label className="block text-sm font-medium text-gray-300 mb-1">{title}</label>
            <div className="flex gap-2">
                <Input value={inputValue} onChange={e => setInputValue(e.target.value)} placeholder={`Add a ${title.toLowerCase().slice(0, -1)}...`} />
                <Button type="button" onClick={addTag}>Add</Button>
            </div>
            <div className="flex flex-wrap gap-2 mt-3">
                {tags.map(tag => (
                    <span key={tag} className="flex items-center gap-2 bg-primary-purple/50 text-white px-3 py-1 rounded-full text-sm">
                        {tag}
                        <button type="button" onClick={() => removeTag(tag)}><Icons.Close className="h-3 w-3" /></button>
                    </span>
                ))}
            </div>
        </div>
    );
};


const PrinterSettingsPage: React.FC = () => {
    const navigate = useNavigate();
    const [settings, setSettings] = useState<PrinterSettings | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    
    useEffect(() => {
        const fetchSettings = async () => {
            try {
                const data = await api.getPrinterSettings();
                setSettings(data);
            } catch (err) {
                setError("Failed to load settings.");
            } finally {
                setLoading(false);
            }
        };
        fetchSettings();
    }, []);

    const handleSave = async () => {
        if (!settings) return;
        setSaving(true);
        setError(null);
        setSuccess(null);
        try {
            await api.updatePrinterSettings(settings);
            setSuccess("Settings saved successfully!");
            setTimeout(() => setSuccess(null), 3000);
        } catch(err: any) {
            setError(err.message || "Failed to save settings.");
        } finally {
            setSaving(false);
        }
    };

    const handleFieldChange = (field: keyof PrinterSettings, value: any) => {
        if(settings) setSettings({ ...settings, [field]: value });
    };

    if (loading) return <Spinner text="Loading Settings..." />;
    if (error && !settings) return <Alert variant="error" message={error} />;
    if (!settings) return null;

    return (
        <div className="max-w-4xl mx-auto">
            <Button variant="ghost" onClick={() => navigate('/printer/dashboard')} className="mb-6">
                <Icons.Back className="mr-2 h-4 w-4" /> Back to Dashboard
            </Button>
            <h1 className="text-3xl font-bold mb-8">Printer Settings</h1>
            {error && <Alert variant="error" message={error} onClose={() => setError(null)} />}
            {success && <Alert variant="success" message={success} onClose={() => setSuccess(null)} />}

            <div className="space-y-8 mt-6">
                <section className="bg-primary-purple/10 border border-primary-purple/30 rounded-lg p-6">
                    <h2 className="text-xl font-semibold text-primary-cyan mb-4">Business Information</h2>
                    <div className="space-y-4">
                        <Input label="Business Name" value={settings.business_name} disabled />
                        <Input label="Email" value={settings.email} disabled />
                        <Input label="Phone" value={settings.phone} disabled />
                        <p className="text-xs text-gray-500">Contact support to update business information.</p>
                    </div>
                </section>

                <section className="bg-primary-purple/10 border border-primary-purple/30 rounded-lg p-6">
                    <h2 className="text-xl font-semibold text-primary-cyan mb-4">Service Details</h2>
                    <div className="space-y-6">
                        <TagInput title="Cities Served" tags={settings.cities_served} onTagsChange={(tags) => handleFieldChange('cities_served', tags)} />
                        <TagInput title="Print Sizes" tags={settings.print_sizes} onTagsChange={(tags) => handleFieldChange('print_sizes', tags)} />
                        <Input label="Base Price per Square Foot (₦)" type="number" value={settings.base_price_per_sqft} onChange={e => handleFieldChange('base_price_per_sqft', parseFloat(e.target.value) || 0)} />
                        <Textarea label="Offers & Promotions" rows={4} placeholder="Enter your current offers or promotions..." value={settings.offers} onChange={e => handleFieldChange('offers', e.target.value)} />
                    </div>
                </section>
                
                <div className="flex justify-end items-center gap-4 pt-4">
                     <Button variant="secondary" onClick={() => navigate('/printer/dashboard')}>Cancel</Button>
                     <Button onClick={handleSave} isLoading={saving} className="bg-green-600 hover:bg-green-700">
                        Save Settings
                     </Button>
                </div>
            </div>
        </div>
    );
};

export default PrinterSettingsPage;
