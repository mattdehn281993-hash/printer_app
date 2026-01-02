import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '../services/supabase';
import { setAuthToken, setUserType } from '../utils/auth';
import { Spinner } from '../components/ui/Spinner';
import { Alert } from '../components/ui/Alert';

type UserType = 'creator' | 'printer';

const AuthCallbackPage: React.FC = () => {
    const navigate = useNavigate();
    const [searchParams] = useSearchParams();
    const [error, setError] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const processingRef = React.useRef(false);

    useEffect(() => {
        if (!supabase) {
            setError('Supabase not configured');
            setIsLoading(false);
            return;
        }

        // Validate that we're on the correct app (prevent redirect from other apps)
        const storedOrigin = sessionStorage.getItem('oauth_origin');
        const currentOrigin = `${window.location.origin}${window.location.port ? `:${window.location.port}` : ''}`;
        
        if (storedOrigin && storedOrigin !== currentOrigin) {
            if (import.meta.env.DEV) {
                console.warn('OAuth callback origin mismatch:', { storedOrigin, currentOrigin });
            }
            // Clear sessionStorage and redirect to home
            sessionStorage.removeItem('oauth_userType');
            sessionStorage.removeItem('oauth_isSignUp');
            sessionStorage.removeItem('oauth_origin');
            setError('Invalid redirect. Please try signing in again.');
            setIsLoading(false);
            setTimeout(() => navigate('/'), 2000);
            return;
        }

        // Get userType from URL params or sessionStorage
        const userTypeParam = searchParams.get('userType') || sessionStorage.getItem('oauth_userType');
        const isSignUpParam = searchParams.get('isSignUp') === 'true' || sessionStorage.getItem('oauth_isSignUp') === 'true';
        
        if (!userTypeParam || (userTypeParam !== 'creator' && userTypeParam !== 'printer')) {
            setError('Invalid user type');
            setIsLoading(false);
            return;
        }

        const userType = userTypeParam as UserType;

        // Use auth state change listener to handle OAuth callback
        // This is more reliable than getSession() for OAuth flows
        const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, session) => {
            if (event === 'SIGNED_IN' && session) {
                handleAuthSuccess(session, userType, isSignUpParam);
            } else if (event === 'SIGNED_OUT') {
                setError('Authentication failed. Please try again.');
                setIsLoading(false);
            }
        });

        // Also try to get session immediately (in case auth state change already fired)
        const checkSession = async () => {
            try {
                // Check URL hash for OAuth tokens (Supabase puts them there)
                const hash = window.location.hash;
                // Don't log hash - it contains sensitive tokens!
                if (import.meta.env.DEV) {
                    console.log('OAuth callback: Processing authentication...');
                }
                
                // Try to get session
                let { data: { session }, error: sessionError } = await supabase.auth.getSession();
                
                if (sessionError) {
                    // Only log error code, not full error details in production
                    if (import.meta.env.DEV) {
                        console.error('Session error:', sessionError);
                    } else {
                        console.error('Session error:', sessionError.code);
                    }
                }
                
                if (session) {
                    if (import.meta.env.DEV) {
                        console.log('Session found immediately');
                    }
                    // Session exists, process it
                    await handleAuthSuccess(session, userType, isSignUpParam);
                } else if (hash && hash.includes('access_token')) {
                    // Hash contains tokens - manually extract and set session
                    if (import.meta.env.DEV) {
                        console.log('Hash contains tokens, extracting manually...');
                    }
                    
                    try {
                        // Extract the token part from the hash
                        // Hash format: #/auth/callback?userType=creator&isSignUp=false#access_token=...&refresh_token=...
                        // We need to find the second # which starts the token part
                        const hashParts = hash.split('#');
                        if (hashParts.length >= 3) {
                            // hashParts[0] is empty, hashParts[1] is the route, hashParts[2] starts with access_token
                            const tokenString = hashParts[2];
                            
                            if (tokenString && tokenString.includes('access_token=')) {
                                // Parse the token string as URL parameters
                                const tokenParams = new URLSearchParams(tokenString);
                                const accessToken = tokenParams.get('access_token');
                                const refreshToken = tokenParams.get('refresh_token') || tokenParams.get('provider_refresh_token') || '';
                                
                                if (accessToken) {
                                    if (import.meta.env.DEV) {
                                        console.log('Extracted access token, setting session...');
                                    }
                                    
                                    // Set the session manually using Supabase's setSession
                                    const { data: { session: newSession }, error: setError } = await supabase.auth.setSession({
                                        access_token: accessToken,
                                        refresh_token: refreshToken,
                                    });
                                    
                                    if (setError) {
                                        // Don't expose full error details in production
                                        if (import.meta.env.DEV) {
                                            console.error('Error setting session:', setError);
                                        } else {
                                            console.error('Error setting session:', setError.code || 'Unknown error');
                                        }
                                        throw setError;
                                    }
                                    
                                    if (newSession) {
                                        if (import.meta.env.DEV) {
                                            console.log('Session set successfully');
                                        }
                                        // Clean up the hash to remove tokens (keep only the route)
                                        const cleanHash = `#${hashParts[1]}`;
                                        window.history.replaceState(null, '', window.location.pathname + cleanHash);
                                        await handleAuthSuccess(newSession, userType, isSignUpParam);
                                        return;
                                    } else {
                                        if (import.meta.env.DEV) {
                                            console.error('Session was null after setSession');
                                        }
                                    }
                                } else {
                                    if (import.meta.env.DEV) {
                                        console.error('No access_token found in hash');
                                    }
                                }
                            }
                        } else {
                            // Try alternative parsing - look for access_token= directly
                            const accessTokenMatch = hash.match(/access_token=([^&]+)/);
                            const refreshTokenMatch = hash.match(/refresh_token=([^&]+)/) || hash.match(/provider_refresh_token=([^&]+)/);
                            
                            if (accessTokenMatch) {
                                const accessToken = accessTokenMatch[1];
                                const refreshToken = refreshTokenMatch ? refreshTokenMatch[1] : '';
                                
                                if (import.meta.env.DEV) {
                                    console.log('Extracted access token (alternative method), setting session...');
                                }
                                
                                const { data: { session: newSession }, error: setError } = await supabase.auth.setSession({
                                    access_token: accessToken,
                                    refresh_token: refreshToken,
                                });
                                
                                if (setError) {
                                    if (import.meta.env.DEV) {
                                        console.error('Error setting session:', setError);
                                    } else {
                                        console.error('Error setting session:', setError.code || 'Unknown error');
                                    }
                                    throw setError;
                                }
                                
                                if (newSession) {
                                    if (import.meta.env.DEV) {
                                        console.log('Session set successfully (alternative method)');
                                    }
                                    // Clean up the hash
                                    window.history.replaceState(null, '', window.location.pathname + '#/auth/callback');
                                    await handleAuthSuccess(newSession, userType, isSignUpParam);
                                    return;
                                }
                            }
                        }
                        
                        // Fallback: wait for Supabase to process
                        if (import.meta.env.DEV) {
                            console.log('Falling back to automatic processing...');
                        }
                        let attempts = 0;
                        const maxAttempts = 10;
                        
                        const checkInterval = setInterval(async () => {
                            attempts++;
                            const { data: { session: retrySession }, error: retryError } = await supabase.auth.getSession();
                            
                            if (retrySession) {
                                if (import.meta.env.DEV) {
                                    console.log('Session found after retry');
                                }
                                clearInterval(checkInterval);
                                await handleAuthSuccess(retrySession, userType, isSignUpParam);
                            } else if (attempts >= maxAttempts) {
                                if (import.meta.env.DEV) {
                                    console.error('Max retries reached, no session found');
                                }
                                clearInterval(checkInterval);
                                setError('No session found. Please try signing in again.');
                                setIsLoading(false);
                            }
                        }, 500);
                    } catch (extractError) {
                        // Don't expose error details in production
                        if (import.meta.env.DEV) {
                            console.error('Error extracting tokens:', extractError);
                        } else {
                            console.error('Error extracting tokens');
                        }
                        setError('Failed to process authentication tokens. Please try again.');
                        setIsLoading(false);
                    }
                } else {
                    // No hash tokens, wait a bit and retry
                    if (import.meta.env.DEV) {
                        console.log('No hash tokens found, waiting and retrying...');
                    }
                    setTimeout(async () => {
                        const { data: { session: retrySession } } = await supabase.auth.getSession();
                        if (retrySession) {
                            if (import.meta.env.DEV) {
                                console.log('Session found after delay');
                            }
                            await handleAuthSuccess(retrySession, userType, isSignUpParam);
                        } else {
                            // If still no session after waiting, show error
                            if (import.meta.env.DEV) {
                                console.error('No session found after retry');
                            }
                            setError('No session found. Please check your Supabase redirect URL configuration.');
                            setIsLoading(false);
                        }
                    }, 2000);
                }
            } catch (err: any) {
                // Don't expose full error details in production
                if (import.meta.env.DEV) {
                    console.error('Error checking session:', err);
                } else {
                    console.error('Error checking session');
                }
                setError('Failed to complete authentication. Please try again.');
                setIsLoading(false);
            }
        };

        checkSession();

        return () => {
            subscription.unsubscribe();
        };
    }, [navigate, searchParams]);

    const handleAuthSuccess = async (session: any, userType: UserType, isSignUpParam: boolean) => {
        // Prevent multiple calls
        if (processingRef.current) {
            return;
        }
        processingRef.current = true;

        try {

            // Get the current user
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            
            if (userError || !user) {
                throw userError || new Error('Failed to get user information');
            }

            // Check if this is a new user (sign up) or existing user (sign in)
            // We can check if user was just created by checking created_at timestamp
            const userCreatedAt = new Date(user.created_at);
            const now = new Date();
            const isNewUser = (now.getTime() - userCreatedAt.getTime()) < 60000; // Created less than 1 minute ago

            // For existing users, determine user_type from their profile
            let actualUserType = userType;
            if (!isNewUser) {
                // Check creators table
                try {
                    const { data: creator, error: creatorError } = await supabase
                        .from('creators')
                        .select('user_id')
                        .eq('user_id', user.id)
                        .maybeSingle();
                    
                    if (!creatorError && creator) {
                        actualUserType = 'creator';
                    } else {
                        // Check printers table
                        const { data: printer, error: printerError } = await supabase
                            .from('printers')
                            .select('user_id')
                            .eq('user_id', user.id)
                            .maybeSingle();
                        
                        if (!printerError && printer) {
                            actualUserType = 'printer';
                        } else {
                            // User exists but no profile - use the userType from OAuth flow
                            // This handles edge cases
                            actualUserType = userType;
                        }
                    }
                } catch (err) {
                    // Don't expose error details in production
                    if (import.meta.env.DEV) {
                        console.error('Error checking user profile:', err);
                    }
                    // Use the userType from OAuth flow as fallback
                    actualUserType = userType;
                }
            }

            // Update metadata with user_type if needed
            const currentUserType = user.user_metadata?.user_type;
            if (!currentUserType || currentUserType !== actualUserType) {
                if (import.meta.env.DEV) {
                    console.log(`Updating user metadata with user_type: ${actualUserType}`);
                }
                const { error: updateError } = await supabase.auth.updateUser({
                    data: {
                        ...user.user_metadata,
                        user_type: actualUserType,
                    }
                });

                if (updateError) {
                    // Don't expose error details in production
                    if (import.meta.env.DEV) {
                        console.error('Failed to update user metadata:', updateError);
                    } else {
                        console.error('Failed to update user metadata');
                    }
                } else {
                    if (import.meta.env.DEV) {
                        console.log('User metadata updated successfully');
                    }
                }
            }

            // ALWAYS check if profile exists and create it if missing
            // This handles both sign up and sign in cases
            if (import.meta.env.DEV) {
                console.log(`Checking for ${actualUserType} profile...`);
            }
            if (actualUserType === 'creator') {
                let existingCreator = null;
                try {
                    const { data, error } = await supabase
                        .from('creators')
                        .select('user_id')
                        .eq('user_id', user.id)
                        .maybeSingle();
                    
                    if (!error && data) {
                        existingCreator = data;
                        if (import.meta.env.DEV) {
                            console.log('Creator profile exists');
                        }
                    } else if (error && error.code !== 'PGRST116') {
                        // Don't expose database errors in production
                        if (import.meta.env.DEV) {
                            console.error('Error checking for creator profile:', error);
                        }
                    }
                } catch (err) {
                    // Don't expose error details in production
                    if (import.meta.env.DEV) {
                        console.error('Exception checking for existing creator:', err);
                    }
                }

                if (!existingCreator) {
                    if (import.meta.env.DEV) {
                        console.log('Creator profile does not exist, creating...');
                    }
                    // Profile doesn't exist, create it
                    const creatorName = user.user_metadata?.name || user.user_metadata?.full_name || user.user_metadata?.display_name || user.email?.split('@')[0] || 'Unknown';
                    
                    const { data: newCreator, error: creatorError } = await supabase
                        .from('creators')
                        .insert({
                            user_id: user.id,
                            name: creatorName,
                            email: user.email || '',
                            bio: user.user_metadata?.bio || null,
                            website_url: user.user_metadata?.website || null,
                            approval_status: 'pending',
                            is_approved: false,
                        })
                        .select()
                        .single();

                    if (creatorError) {
                        if (creatorError.code === '23505') {
                            // Duplicate key - profile was probably created by trigger
                            if (import.meta.env.DEV) {
                                console.log('Creator profile already exists (likely created by trigger)');
                            }
                        } else if (creatorError.code === '42501') {
                            // RLS policy violation - profile might have been created by trigger
                            if (import.meta.env.DEV) {
                                console.log('RLS blocked creator profile creation (likely already exists via trigger)');
                            }
                        } else {
                            // Don't expose database structure in error logs
                            if (import.meta.env.DEV) {
                                console.error('Failed to create creator profile:', creatorError);
                                console.error('Error details:', {
                                    code: creatorError.code,
                                    message: creatorError.message,
                                    details: creatorError.details,
                                    hint: creatorError.hint
                                });
                            } else {
                                console.error('Failed to create creator profile:', creatorError.code);
                            }
                            // Don't throw - user can still sign in and profile might exist
                        }
                    } else {
                        if (import.meta.env.DEV) {
                            console.log('✅ Creator profile created successfully');
                        }
                    }
                }
            } else if (actualUserType === 'printer') {
                let existingPrinter = null;
                try {
                    const { data, error } = await supabase
                        .from('printers')
                        .select('user_id')
                        .eq('user_id', user.id)
                        .maybeSingle();
                    
                    if (!error && data) {
                        existingPrinter = data;
                        if (import.meta.env.DEV) {
                            console.log('Printer profile exists');
                        }
                    } else if (error && error.code !== 'PGRST116') {
                        // Don't expose database errors in production
                        if (import.meta.env.DEV) {
                            console.error('Error checking for printer profile:', error);
                        }
                    }
                } catch (err) {
                    // Don't expose error details in production
                    if (import.meta.env.DEV) {
                        console.error('Exception checking for existing printer:', err);
                    }
                }

                // Don't try to create printer profile here - let user complete it in the dashboard
                // This avoids RLS issues and allows users to sign in smoothly
                if (import.meta.env.DEV) {
                    console.log('Printer profile will be created when user completes profile setup');
                }
                // Profile creation will happen in CompleteProfilePage
            }

            // SECURITY: Supabase automatically manages tokens in secure storage
            // No need to manually store in localStorage (XSS vulnerable)
            // Just set user type (non-sensitive data, safe in localStorage)
            setUserType(actualUserType);
            // Token is already stored by Supabase when session is created

            // Clean up sessionStorage
            sessionStorage.removeItem('oauth_userType');
            sessionStorage.removeItem('oauth_isSignUp');
            sessionStorage.removeItem('oauth_origin');

            // Always redirect - if profile is missing, Layout will handle redirecting to complete-profile
            // Don't block on profile creation - let user complete it later
            if (import.meta.env.DEV) {
                console.log(`Redirecting to ${actualUserType} dashboard...`);
            }
            navigate(`/${actualUserType}/dashboard`, { replace: true });
            setIsLoading(false);
        } catch (err: any) {
            // Don't expose full error details in production
            if (import.meta.env.DEV) {
                console.error('OAuth callback error:', err);
            } else {
                console.error('OAuth callback error');
            }
            setError(err.message || 'Failed to complete authentication. Please try again.');
            setIsLoading(false);
            
            // Clean up sessionStorage on error
            sessionStorage.removeItem('oauth_userType');
            sessionStorage.removeItem('oauth_isSignUp');
            sessionStorage.removeItem('oauth_origin');
        }
    };

    if (error) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-background p-4">
                <div className="w-full max-w-md space-y-4">
                    <Alert variant="error" message={error} />
                    <button
                        onClick={() => navigate('/')}
                        className="w-full px-4 py-2 bg-primary-purple hover:bg-primary-purple/80 text-white rounded-lg font-semibold transition-colors"
                    >
                        Go to Home
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen flex items-center justify-center bg-background">
            <div className="text-center space-y-4">
                <Spinner text="Completing authentication..." />
            </div>
        </div>
    );
};

export default AuthCallbackPage;

