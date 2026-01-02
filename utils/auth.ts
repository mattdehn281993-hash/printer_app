/**
 * Authentication utilities
 * Handles Supabase token management
 * 
 * SECURITY: No longer stores tokens in localStorage (XSS vulnerable)
 * Uses Supabase's built-in session management instead (more secure)
 */

/**
 * Get auth token from Supabase session (not localStorage)
 * SECURITY: Uses Supabase's secure session storage instead of localStorage
 */
export const getAuthToken = async (): Promise<string | null> => {
  try {
    const { supabase } = await import('./supabase');
    if (!supabase) return null;
    
    const { data: { session }, error } = await supabase.auth.getSession();
    
    if (error || !session) {
      return null;
    }
    
    return session.access_token;
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('Error getting auth token:', error);
    }
    return null;
  }
};

/**
 * Set auth token - NO-OP (Supabase handles this automatically)
 * SECURITY: Tokens are now managed by Supabase, not stored in localStorage
 */
export const setAuthToken = (_token: string): void => {
  // NO-OP: Supabase automatically manages tokens in secure storage
  // This function is kept for backward compatibility but does nothing
  // The token is already stored by Supabase when session is created
};

/**
 * Remove auth token - Signs out from Supabase
 * SECURITY: Uses Supabase's secure signOut instead of clearing localStorage
 */
export const removeAuthToken = async (): Promise<void> => {
  try {
    const { supabase } = await import('./supabase');
    if (supabase) {
      await supabase.auth.signOut();
    }
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('Error removing auth token:', error);
    }
  }
  
  // Still clear userType from localStorage (non-sensitive data)
  localStorage.removeItem('userType');
};

/**
 * Get user type from localStorage (non-sensitive, safe to store)
 */
export const getUserType = (): 'creator' | 'printer' | null => {
  return localStorage.getItem('userType') as 'creator' | 'printer' | null;
};

/**
 * Set user type in localStorage (non-sensitive, safe to store)
 */
export const setUserType = (userType: 'creator' | 'printer'): void => {
  localStorage.setItem('userType', userType);
};

