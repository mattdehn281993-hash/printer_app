/**
 * Admin utilities
 * Check if current user is an admin
 * SECURITY: Uses Supabase session instead of localStorage token
 */

/**
 * Check if current user is admin
 * This checks user metadata for admin role
 * SECURITY: Uses Supabase session instead of localStorage token
 */
export const checkIsAdmin = async (): Promise<boolean> => {
  try {
    const { supabase } = await import('../services/supabase');
    if (!supabase) return false;

    // Get current session first (secure check)
    const { data: { session }, error: sessionError } = await supabase.auth.getSession();
    if (sessionError || !session) return false;

    const { data: { user }, error } = await supabase.auth.getUser();
    if (error || !user) return false;

    // Check if user has admin role in metadata
    const isAdmin = 
      user.email?.endsWith('@admin.com') || 
      user.user_metadata?.role === 'admin' ||
      user.app_metadata?.role === 'admin';

    return isAdmin;
  } catch (error) {
    if (import.meta.env.DEV) {
      console.error('Error checking admin status:', error);
    }
    return false;
  }
};

