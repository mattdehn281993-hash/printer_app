import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Icons } from '../components/icons';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { Textarea } from '../components/ui/Textarea';
import { Alert } from '../components/ui/Alert';
import { signInWithEmail, signUpWithEmail, signInWithGoogle } from '../services/supabase';

type UserType = 'creator' | 'printer';

interface AuthPageProps {
    onAuthSuccess: (userType: UserType) => void;
}

const AuthPage: React.FC<AuthPageProps> = ({ onAuthSuccess }) => {
    const { userType } = useParams<{ userType: UserType }>();
    const navigate = useNavigate();

    const [isLogin, setIsLogin] = useState(true);
    const [isLoading, setIsLoading] = useState(false);
    const [isGoogleLoading, setIsGoogleLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [successMessage, setSuccessMessage] = useState<string | null>(null);
    
    // Common fields
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    
    // Creator fields
    const [creatorName, setCreatorName] = useState('');
    const [bio, setBio] = useState('');
    const [website, setWebsite] = useState('');
    const [terms, setTerms] = useState(false);

    // Printer fields
    const [businessName, setBusinessName] = useState('');
    const [phone, setPhone] = useState('');
    const [cities, setCities] = useState('');
    
    useEffect(() => {
        if (userType !== 'creator' && userType !== 'printer') {
            navigate('/');
        }
    }, [userType, navigate]);

    const handleGoogleAuth = async () => {
        setIsGoogleLoading(true);
        setError(null);
        setSuccessMessage(null);

        try {
            const { error } = await signInWithGoogle(userType!, undefined, !isLogin);
            if (error) {
                throw error;
            }
            // OAuth redirects to Google, so we don't need to do anything else here
            // Don't set loading to false - we're redirecting
        } catch (err: any) {
            setError(err.message || 'Failed to sign in with Google');
            setIsGoogleLoading(false);
        }
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setIsLoading(true);
        setError(null);
        setSuccessMessage(null);

        try {
            if (isLogin) {
                // Sign in with Supabase
                const { error } = await signInWithEmail(email, password, userType!);
                if (error) {
                    throw error;
                }
                onAuthSuccess(userType!);
            } else {
                // Sign up flow
                if (password !== confirmPassword) throw new Error("Passwords do not match.");
                
                // Prepare metadata based on user type
                let metadata: Record<string, any> = {};
                
                if (userType === 'creator') {
                    if (!terms) throw new Error("You must accept the terms and conditions.");
                    metadata = {
                        name: creatorName,
                        bio: bio || null,
                        website: website || null,
                        user_type: 'creator',
                    };
                } else if (userType === 'printer') {
                    metadata = {
                        business_name: businessName,
                        phone: phone || null,
                        cities_served: cities,
                        user_type: 'printer',
                    };
                }

                // Sign up with Supabase
                const { error: signUpError, user } = await signUpWithEmail(email, password, metadata);
                
                if (signUpError) {
                    throw signUpError;
                }

                // After Supabase signup, create the creator/printer profile
                // This is a fallback in case the database trigger fails
                if (user) {
                    try {
                        const { supabase } = await import('../services/supabase');
                        
                        if (userType === 'creator') {
                            // Create creator profile (fallback if trigger didn't work)
                            // Make sure name is not empty (required field)
                            const creatorNameToUse = creatorName.trim() || user.email || email || 'Unknown';
                            
                            const { error: creatorError } = await supabase
                                .from('creators')
                                .insert({
                                    user_id: user.id,
                                    name: creatorNameToUse, // Required field - must not be empty
                                    email: user.email || email, // Required field
                                    bio: bio?.trim() || null,
                                    website_url: website?.trim() || null,
                                    approval_status: 'pending',
                                    is_approved: false,
                                })
                                .select()
                                .single();
                            
                            if (creatorError) {
                                // If it's a duplicate key error, the trigger probably worked
                                if (creatorError.code === '23505') {
                                    if (import.meta.env.DEV) {
                                        console.log('Creator profile already exists (trigger worked)');
                                    }
                                } 
                                // If it's an RLS policy error, the trigger probably worked
                                else if (creatorError.code === '42501') {
                                    if (import.meta.env.DEV) {
                                        console.log('Creator profile already exists (trigger worked, RLS blocking fallback)');
                                    }
                                }
                                else {
                                    // Don't expose error details in production
                                    if (import.meta.env.DEV) {
                                        console.error('Failed to create creator profile:', creatorError);
                                    } else {
                                        console.error('Failed to create creator profile');
                                    }
                                    // Don't fail signup, just log the error - trigger might have worked
                                }
                            }
                            
                            setSuccessMessage("✅ Creator account created successfully! It's now pending admin approval.");
                        } else if (userType === 'printer') {
                            // Create printer profile (fallback if trigger didn't work)
                            const { error: printerError } = await supabase
                                .from('printers')
                                .insert({
                                    user_id: user.id,
                                    business_name: businessName,
                                    email: user.email || email,
                                    phone: phone || null,
                                    cities_served: cities || '',
                                    approval_status: 'pending',
                                    is_approved: false,
                                    is_active: false,
                                })
                                .select()
                                .single();
                            
                            if (printerError) {
                                // If it's a duplicate key error, the trigger probably worked
                                if (printerError.code === '23505') {
                                    if (import.meta.env.DEV) {
                                        console.log('Printer profile already exists (trigger worked)');
                                    }
                                }
                                // If it's an RLS policy error, the trigger probably worked
                                else if (printerError.code === '42501') {
                                    if (import.meta.env.DEV) {
                                        console.log('Printer profile already exists (trigger worked, RLS blocking fallback)');
                                    }
                                }
                                else {
                                    // Don't expose error details in production
                                    if (import.meta.env.DEV) {
                                        console.error('Failed to create printer profile:', printerError);
                                    } else {
                                        console.error('Failed to create printer profile');
                                    }
                                    // Don't fail signup, just log the error - trigger might have worked
                                }
                            }
                            
                            setSuccessMessage("✅ Printer account created successfully! It's now pending admin approval.");
                        }
                    } catch (backendError: any) {
                        // If backend profile creation fails, still show success for Supabase signup
                        if (import.meta.env.DEV) {
                            console.error('Backend profile creation error:', backendError);
                        } else {
                            console.error('Backend profile creation error');
                        }
                        setSuccessMessage("✅ Account created! Please log in to complete your profile.");
                    }
                } else {
                    setSuccessMessage("✅ Account created! Please check your email to confirm your account.");
                }
                
                setIsLogin(true);
            }
        } catch (err: any) {
            setError(err.message || 'An unexpected error occurred.');
        } finally {
            setIsLoading(false);
        }
    };
    
    const pageTitle = userType === 'creator' ? 'Creator Account' : 'Printer Account';
    const Icon = userType === 'creator' ? Icons.Creator : Icons.Printer;

    return (
        <div className="min-h-screen flex items-center justify-center bg-background p-4">
            <div className="w-full max-w-md space-y-8">
                <button onClick={() => navigate('/')} className="absolute top-4 left-4 text-gray-400 hover:text-white transition-colors">
                    <Icons.Back className="h-6 w-6" />
                </button>
                <div className="text-center">
                    <Icon className="mx-auto h-12 w-12 text-primary-cyan" />
                    <h2 className="mt-6 text-3xl font-extrabold text-white">
                        {isLogin ? `Sign in to your ${pageTitle}` : `Create a new ${pageTitle}`}
                    </h2>
                </div>

                {error && <Alert variant="error" message={error} onClose={() => setError(null)} />}
                {successMessage && <Alert variant="success" message={successMessage} />}

                <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                    <div className="rounded-md shadow-sm -space-y-px flex flex-col gap-4">
                       <Input id="email-address" name="email" type="email" required placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
                       <Input id="password" name="password" type="password" required placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />

                        {!isLogin && (
                            <>
                               <Input id="confirm-password" name="confirm-password" type="password" required placeholder="Confirm Password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
                                {userType === 'creator' && <>
                                    <Input id="creator-name" name="creator-name" type="text" required placeholder="Creator Name/Username" value={creatorName} onChange={(e) => setCreatorName(e.target.value)} />
                                    <Textarea id="bio" name="bio" rows={3} placeholder="Bio/Description (optional)" value={bio} onChange={(e) => setBio(e.target.value)} />
                                    <Input id="website" name="website" type="url" placeholder="Portfolio/Website URL (optional)" value={website} onChange={(e) => setWebsite(e.target.value)} />
                                    <div className="flex items-center">
                                        <input id="terms" name="terms" type="checkbox" checked={terms} onChange={(e) => setTerms(e.target.checked)} className="h-4 w-4 text-primary-purple bg-gray-700 border-gray-600 rounded focus:ring-primary-cyan" />
                                        <label htmlFor="terms" className="ml-2 block text-sm text-gray-400"> I agree to the <a href="#" className="font-medium text-primary-cyan hover:text-primary-cyan/80">Terms</a></label>
                                    </div>
                                </>}
                                {userType === 'printer' && <>
                                    <Input id="business-name" name="business-name" type="text" required placeholder="Business Name" value={businessName} onChange={(e) => setBusinessName(e.target.value)} />
                                    <Input id="phone" name="phone" type="tel" placeholder="Phone Number (optional)" value={phone} onChange={(e) => setPhone(e.target.value)} />
                                    <Input id="cities" name="cities" type="text" required placeholder="Cities Served (comma-separated)" value={cities} onChange={(e) => setCities(e.target.value)} />
                                </>}
                            </>
                        )}
                    </div>

                    <Button type="submit" className="w-full" isLoading={isLoading}>
                        {isLogin ? 'Sign In' : 'Create Account'}
                    </Button>
                </form>

                <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                        <div className="w-full border-t border-gray-600"></div>
                    </div>
                    <div className="relative flex justify-center text-sm">
                        <span className="px-2 bg-background text-gray-400">Or continue with</span>
                    </div>
                </div>

                <Button
                    type="button"
                    variant="secondary"
                    className="w-full"
                    onClick={handleGoogleAuth}
                    disabled={isLoading || isGoogleLoading}
                    isLoading={isGoogleLoading}
                >
                    {!isGoogleLoading && (
                        <svg className="w-5 h-5" viewBox="0 0 24 24">
                            <path
                                fill="currentColor"
                                d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                            />
                            <path
                                fill="currentColor"
                                d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                            />
                            <path
                                fill="currentColor"
                                d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                            />
                            <path
                                fill="currentColor"
                                d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                            />
                        </svg>
                    )}
                    {isLogin ? 'Sign in with Google' : 'Sign up with Google'}
                </Button>

                <p className="text-center text-sm text-gray-400">
                    {isLogin ? "Don't have an account?" : 'Already have an account?'}
                    <button onClick={() => setIsLogin(!isLogin)} className="font-medium text-primary-cyan hover:text-primary-cyan/80 ml-1">
                        {isLogin ? 'Sign Up' : 'Sign In'}
                    </button>
                </p>
            </div>
        </div>
    );
};

export default AuthPage;
