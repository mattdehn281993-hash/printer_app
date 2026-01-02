/**
 * Supabase Client
 * Handles authentication with Supabase
 * SECURITY: Tokens are managed by Supabase, not stored in localStorage
 */
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../utils/config';
import { removeAuthToken, setUserType } from '../utils/auth';

// Initialize Supabase client
export const supabase: SupabaseClient | null = (() => {
  if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    console.warn('Supabase credentials not configured. Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.local');
    return null;
  }

  try {
    return createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  } catch (error) {
    console.error('Failed to initialize Supabase client:', error);
    return null;
  }
})();

/**
 * Sign in with email and password
 */
export const signInWithEmail = async (
  email: string,
  password: string,
  userType: 'creator' | 'printer'
): Promise<{ error: Error | null }> => {
  if (!supabase) {
    return { error: new Error('Supabase not configured. Please check your environment variables.') };
  }

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { error };
    }

    // SECURITY: Supabase automatically manages tokens in secure storage
    // No need to manually store in localStorage (XSS vulnerable)
    if (data.session) {
      setUserType(userType);
      // Token is automatically stored by Supabase in secure session storage
    }

    return { error: null };
  } catch (err: any) {
    return { error: err instanceof Error ? err : new Error('Failed to sign in') };
  }
};

/**
 * Sign up with email and password
 */
export const signUpWithEmail = async (
  email: string,
  password: string,
  metadata?: Record<string, any>
): Promise<{ error: Error | null; user?: any }> => {
  if (!supabase) {
    return { error: new Error('Supabase not configured. Please check your environment variables.') };
  }

  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
        data: metadata || {},
      },
    });

    if (error) {
      return { error };
    }

    // SECURITY: Supabase automatically manages tokens in secure storage
    // No need to manually store in localStorage (XSS vulnerable)
    // Note: Supabase may not return a session immediately if email confirmation is required
    // Token is automatically stored by Supabase in secure session storage if session exists

    return { error: null, user: data.user };
  } catch (err: any) {
    return { error: err instanceof Error ? err : new Error('Failed to sign up') };
  }
};

/**
 * Sign out
 */
export const signOut = async (): Promise<void> => {
  if (supabase) {
    try {
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Error signing out from Supabase:', error);
    }
  }
  
  removeAuthToken();
};

/**
 * Sign in with Google OAuth
 */
export const signInWithGoogle = async (
  userType: 'creator' | 'printer',
  redirectTo?: string,
  isSignUp: boolean = false
): Promise<{ error: Error | null }> => {
  if (!supabase) {
    return { error: new Error('Supabase not configured. Please check your environment variables.') };
  }

  try {
    // Get the current origin for redirect URL
    // For HashRouter, we need to use the full URL with hash
    const origin = window.location.origin;
    // Include port if present (for localhost development)
    const port = window.location.port ? `:${window.location.port}` : '';
    const fullOrigin = `${origin}${port}`;
    
    // Make redirect URL explicit and app-specific
    // Add app identifier to prevent conflicts with other apps using same Supabase project
    const redirectUrl = redirectTo || `${fullOrigin}/#/auth/callback?userType=${userType}&isSignUp=${isSignUp}&app=portal`;
    
    // Store userType in sessionStorage for callback to access
    sessionStorage.setItem('oauth_userType', userType);
    sessionStorage.setItem('oauth_isSignUp', String(isSignUp));
    sessionStorage.setItem('oauth_origin', fullOrigin); // Store origin to validate on callback
    
    if (import.meta.env.DEV) {
    console.log('Initiating Google OAuth with redirect URL:', redirectUrl);
      console.log('Current origin:', fullOrigin);
    }
    
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: redirectUrl,
        queryParams: {
          access_type: 'offline',
          prompt: 'consent',
        },
      },
    });

    if (error) {
      return { error };
    }

    // Note: OAuth redirects to Google, so we don't get a response here
    // The callback will handle the session creation
    return { error: null };
  } catch (err: any) {
    return { error: err instanceof Error ? err : new Error('Failed to sign in with Google') };
  }
};

/**
 * Get current session
 * SECURITY: Uses Supabase's secure session storage, no localStorage
 */
export const getCurrentSession = async (): Promise<{ access_token: string | null }> => {
  if (!supabase) {
    return { access_token: null };
  }

  try {
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error) {
      if (import.meta.env.DEV) {
        console.error('Error getting session:', error);
      }
      return { access_token: null };
    }

    // Return token from Supabase session (secure storage)
    // Supabase automatically manages tokens, no need for localStorage
    return { access_token: session?.access_token || null };
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('Error getting session:', error);
    }
    return { access_token: null };
  }
};

