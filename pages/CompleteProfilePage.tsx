import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../services/supabase';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Alert } from '../components/ui/Alert';
import { Icons } from '../components/icons';
import { api } from '../services/api';
import { validateName, validateBusinessName, validateDescription, validateUrl, validatePhone, validateCities } from '../utils/validation';
import { getUserFriendlyError, logTechnicalError } from '../utils/errorMapper';

type UserType = 'creator' | 'printer';

interface CompleteProfilePageProps {
    userType: UserType;
}

const CompleteProfilePage: React.FC<CompleteProfilePageProps> = ({ userType }) => {
    const navigate = useNavigate();
    
    // Creator fields
    const [creatorName, setCreatorName] = useState('');
    const [bio, setBio] = useState('');
    const [website, setWebsite] = useState('');
    const [terms, setTerms] = useState(false);
    
    // Printer fields
    const [businessName, setBusinessName] = useState('');
    const [phone, setPhone] = useState('');
    const [cities, setCities] = useState('');
    
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [userEmail, setUserEmail] = useState<string>('');

    useEffect(() => {
        const getUserInfo = async () => {
            try {
                const { data: { user } } = await supabase.auth.getUser();
                if (user) {
                    setUserEmail(user.email || '');
                    // Pre-fill with Google info if available
                    if (userType === 'creator') {
                        setCreatorName(user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || '');
                        setBio(user.user_metadata?.bio || '');
                        setWebsite(user.user_metadata?.website || '');
                    } else {
                        setBusinessName(user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split('@')[0] || '');
                        setPhone(user.user_metadata?.phone || '');
                        setCities(user.user_metadata?.cities_served || '');
                    }
                }
            } catch (err) {
                console.error('Error getting user info:', err);
            }
        };
        getUserInfo();
    }, [userType]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);

        try {
            if (!supabase) {
                throw new Error('Supabase not configured');
            }

            const { data: { user } } = await supabase.auth.getUser();
            if (!user) {
                throw new Error('Not authenticated');
            }

            if (userType === 'creator') {
                // Validate creator fields
                const nameValidation = validateName(creatorName, 'Creator name');
                if (!nameValidation.valid) {
                    throw new Error(nameValidation.error || 'Invalid creator name');
                }

                const bioValidation = validateDescription(bio, 'Bio');
                if (!bioValidation.valid) {
                    throw new Error(bioValidation.error || 'Invalid bio');
                }

                if (website.trim()) {
                    const urlValidation = validateUrl(website);
                    if (!urlValidation.valid) {
                        throw new Error(urlValidation.error || 'Invalid website URL');
                    }
                }

                if (!terms) {
                    throw new Error('You must accept the terms and conditions');
                }

                const { data: newCreator, error: creatorError } = await supabase
                    .from('creators')
                    .insert({
                        user_id: user.id,
                        name: creatorName.trim(),
                        email: user.email || userEmail,
                        bio: bio.trim() || null,
                        website_url: website.trim() || null,
                        approval_status: 'pending',
                        is_approved: false,
                    })
                    .select()
                    .single();

                if (creatorError) {
                    if (creatorError.code === '23505') {
                        // Profile already exists, update it instead
                        const { error: updateError } = await supabase
                            .from('creators')
                            .update({
                                name: creatorName.trim(),
                                bio: bio.trim() || null,
                                website_url: website.trim() || null,
                            })
                            .eq('user_id', user.id);

                        if (updateError) {
                            logTechnicalError(updateError, 'CompleteProfilePage - Creator Update');
                            throw new Error(getUserFriendlyError(updateError));
                        }
                    } else {
                        logTechnicalError(creatorError, 'CompleteProfilePage - Creator Create');
                        throw new Error(getUserFriendlyError(creatorError));
                    }
                }

                // Update user metadata
                await supabase.auth.updateUser({
                    data: {
                        ...user.user_metadata,
                        user_type: 'creator',
                        name: creatorName.trim(),
                        bio: bio.trim() || null,
                        website: website.trim() || null,
                    }
                });
            } else {
                // Validate printer fields
                const businessNameValidation = validateBusinessName(businessName);
                if (!businessNameValidation.valid) {
                    throw new Error(businessNameValidation.error || 'Invalid business name');
                }

                if (phone.trim()) {
                    const phoneValidation = validatePhone(phone);
                    if (!phoneValidation.valid) {
                        throw new Error(phoneValidation.error || 'Invalid phone number');
                    }
                }

                const citiesValidation = validateCities(cities);
                if (!citiesValidation.valid) {
                    throw new Error(citiesValidation.error || 'Invalid cities');
                }

                // Use validated cities array
                const citiesArray = citiesValidation.citiesArray || [];

                const { data: newPrinter, error: printerError } = await supabase
                    .from('printers')
                    .insert({
                        user_id: user.id,
                        business_name: businessName.trim(),
                        email: user.email || userEmail,
                        phone: phone.trim() || null,
                        cities_served: citiesArray, // Array instead of string
                        approval_status: 'pending',
                        is_approved: false,
                        is_active: false,
                    })
                    .select()
                    .single();

                if (printerError) {
                    if (printerError.code === '23505') {
                        // Profile already exists, update it instead
                        // Convert comma-separated cities string to array
                        const citiesArray = cities.trim()
                            .split(',')
                            .map(city => city.trim())
                            .filter(city => city.length > 0);

                        const { error: updateError } = await supabase
                            .from('printers')
                            .update({
                                business_name: businessName.trim(),
                                phone: phone.trim() || null,
                                cities_served: citiesArray, // Array instead of string
                            })
                            .eq('user_id', user.id);

                        if (updateError) {
                            logTechnicalError(updateError, 'CompleteProfilePage - Printer Update');
                            throw new Error(getUserFriendlyError(updateError));
                        }
                    } else {
                        logTechnicalError(printerError, 'CompleteProfilePage - Printer Create');
                        throw new Error(getUserFriendlyError(printerError));
                    }
                }

                // Update user metadata
                await supabase.auth.updateUser({
                    data: {
                        ...user.user_metadata,
                        user_type: 'printer',
                        business_name: businessName.trim(),
                        phone: phone.trim() || null,
                        cities_served: cities.trim(),
                    }
                });
            }

            // Redirect to dashboard
            // Small delay to ensure profile is committed, then redirect
            // Don't reload - just navigate and let Layout refetch
            setTimeout(() => {
                navigate(`/${userType}/dashboard`, { replace: true });
            }, 300);
        } catch (err: any) {
            logTechnicalError(err, 'CompleteProfilePage');
            setError(getUserFriendlyError(err));
        } finally {
            setIsLoading(false);
        }
    };

    const pageTitle = userType === 'creator' ? 'Complete Your Creator Profile' : 'Complete Your Printer Profile';
    const Icon = userType === 'creator' ? Icons.Creator : Icons.Printer;

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <div className="w-full max-w-md space-y-8">
                <div className="text-center">
                    <Icon className="mx-auto h-12 w-12 text-primary-cyan" />
                    <h2 className="mt-6 text-3xl font-extrabold text-white">
                        {pageTitle}
                    </h2>
                    <p className="mt-2 text-sm text-gray-400">
                        Please complete your profile to continue
                    </p>
                </div>

                {error && <Alert variant="error" message={error} onClose={() => setError(null)} />}

                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    <div className="rounded-md shadow-sm -space-y-px flex flex-col gap-4">
                        {userType === 'creator' ? (
                            <>
                                <Input
                                    id="creator-name"
                                    name="creator-name"
                                    type="text"
                                    required
                                    placeholder="Creator Name/Username"
                                    value={creatorName}
                                    onChange={(e) => setCreatorName(e.target.value)}
                                />
                                <Textarea
                                    id="bio"
                                    name="bio"
                                    rows={3}
                                    placeholder="Bio/Description (optional)"
                                    value={bio}
                                    onChange={(e) => setBio(e.target.value)}
                                />
                                <Input
                                    id="website"
                                    name="website"
                                    type="url"
                                    placeholder="Portfolio/Website URL (optional)"
                                    value={website}
                                    onChange={(e) => setWebsite(e.target.value)}
                                />
                                <div className="flex items-center">
                                    <input
                                        id="terms"
                                        name="terms"
                                        type="checkbox"
                                        checked={terms}
                                        onChange={(e) => setTerms(e.target.checked)}
                                        className="h-4 w-4 text-primary-purple bg-gray-700 border-gray-600 rounded focus:ring-primary-cyan"
                                    />
                                    <label htmlFor="terms" className="ml-2 block text-sm text-gray-400">
                                        I agree to the{' '}
                                        <a href="#" className="font-medium text-primary-cyan hover:text-primary-cyan/80">
                                            Terms
                                        </a>
                                    </label>
                                </div>
                            </>
                        ) : (
                            <>
                                <Input
                                    id="business-name"
                                    name="business-name"
                                    type="text"
                                    required
                                    placeholder="Business Name"
                                    value={businessName}
                                    onChange={(e) => setBusinessName(e.target.value)}
                                />
                                <Input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    placeholder="Phone Number (optional)"
                                    value={phone}
                                    onChange={(e) => setPhone(e.target.value)}
                                />
                                <Input
                                    id="cities"
                                    name="cities"
                                    type="text"
                                    required
                                    placeholder="Cities Served (comma-separated)"
                                    value={cities}
                                    onChange={(e) => setCities(e.target.value)}
                                />
                            </>
                        )}
                    </div>

                    <Button type="submit" className="w-full" isLoading={isLoading}>
                        Complete Profile
                    </Button>
                </form>
            </div>
        </div>
    );
};

export default CompleteProfilePage;

