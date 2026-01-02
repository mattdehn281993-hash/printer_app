# Google OAuth Redirect Fix

## Problem
Google OAuth was redirecting users back to the login page instead of the dashboard after authentication. This was caused by:
1. Multiple apps using the same Supabase project and conflicting redirect URLs
2. Session not being detected immediately after OAuth callback
3. App checking auth state before OAuth session was established

## Solution Implemented

### 1. Auth State Listener in App.tsx
- Added Supabase auth state listener to detect when OAuth completes
- Automatically updates session state when user signs in via OAuth
- Prevents redirect loops by detecting auth state changes in real-time

### 2. App-Specific Redirect URLs
- Made redirect URLs explicit and app-specific
- Added `app=portal` parameter to identify this app
- Includes port number for localhost development
- Stores origin in sessionStorage to validate on callback

### 3. Origin Validation
- Validates that OAuth callback is from the same origin that initiated OAuth
- Prevents redirects from other apps using the same Supabase project
- Clears sessionStorage and redirects to home if origin mismatch detected

### 4. Improved Session Detection
- Better handling of OAuth token extraction from URL hash
- Multiple fallback methods to detect session after OAuth
- Proper cleanup of sessionStorage after successful/failed auth

## Supabase Configuration Required

### Step 1: Configure Redirect URLs in Supabase Dashboard

1. Go to **Supabase Dashboard** → **Authentication** → **URL Configuration**
2. Under **Redirect URLs**, add these URLs:

**For Development (Portal App):**
```
http://localhost:5173/#/auth/callback
http://localhost:5173/#/auth/callback?app=portal
```

**For Production (Portal App):**
```
https://your-portal-domain.com/#/auth/callback
https://your-portal-domain.com/#/auth/callback?app=portal
```

**Important Notes:**
- Include the `#/auth/callback` part (with hash) - this is required for HashRouter
- Add the `app=portal` variant to prevent conflicts
- Make sure these URLs are DIFFERENT from your other app's redirect URLs
- If you have multiple apps, each should have its own unique redirect URL pattern

### Step 2: Verify Google OAuth Provider Settings

1. Go to **Supabase Dashboard** → **Authentication** → **Providers**
2. Find **Google** in the list
3. Verify it's enabled
4. Check that **Authorized redirect URIs** in Google Cloud Console includes:
   ```
   https://[your-project-ref].supabase.co/auth/v1/callback
   ```

### Step 3: Test the Flow

1. Start your dev server: `npm run dev`
2. Navigate to the auth page
3. Click "Sign in with Google"
4. Complete Google OAuth
5. You should be redirected to the dashboard (not back to login)

## How It Works Now

1. **User clicks "Sign in with Google"**
   - App stores origin and userType in sessionStorage
   - Redirects to Google OAuth with app-specific redirect URL

2. **Google redirects back to Supabase**
   - Supabase processes OAuth and creates session
   - Redirects to the callback URL specified in step 1

3. **Callback page receives OAuth tokens**
   - Validates origin matches the one that initiated OAuth
   - Extracts tokens from URL hash
   - Creates/updates user profile
   - Sets userType in localStorage

4. **App.tsx detects auth state change**
   - Auth state listener fires `SIGNED_IN` event
   - Updates session state automatically
   - User is redirected to dashboard

## Troubleshooting

### Still redirecting to login?
- Check browser console for errors
- Verify redirect URL is in Supabase allowed list
- Check that origin validation is passing (check sessionStorage)
- Ensure Supabase auth state listener is working (check console logs in dev mode)

### Redirecting to wrong app?
- Verify redirect URLs are unique for each app
- Check that `oauth_origin` in sessionStorage matches current origin
- Ensure each app has its own redirect URL pattern in Supabase

### Session not detected?
- Check browser console for session errors
- Verify Supabase credentials are correct
- Check that tokens are being extracted from URL hash
- Look for RLS (Row Level Security) errors in console

## Multiple Apps Using Same Supabase Project

If you have multiple apps using the same Supabase project:

1. **Use different redirect URL patterns:**
   - Portal App: `/#/auth/callback?app=portal`
   - Main App: `/#/auth/callback?app=main`
   - Or use different paths: `/portal/auth/callback` vs `/main/auth/callback`

2. **Add all redirect URLs to Supabase:**
   - Add both apps' redirect URLs to the allowed list
   - Supabase will accept redirects to any URL in the list

3. **Origin validation prevents cross-app redirects:**
   - Each app validates its own origin
   - Prevents one app from handling another app's OAuth callback

## Security Notes

- Origin validation prevents redirect attacks
- SessionStorage is cleared after successful/failed auth
- Tokens are stored securely by Supabase (not in localStorage)
- UserType is stored in localStorage (non-sensitive, safe)

