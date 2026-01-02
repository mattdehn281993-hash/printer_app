# Google Authentication Setup Guide

## ✅ Code Implementation Complete

The Google authentication code is fully implemented. You just need to configure Supabase.

## 🔧 Required Supabase Configuration

### Step 1: Configure Redirect URL in Supabase

1. Go to your **Supabase Dashboard**: https://app.supabase.com
2. Select your project
3. Go to **Authentication** → **URL Configuration**
4. Under **Redirect URLs**, add these URLs:

**For Development:**
```
http://localhost:5173/#/auth/callback
http://localhost:3000/#/auth/callback
http://localhost:5174/#/auth/callback
```

**For Production:**
```
https://yourdomain.com/#/auth/callback
```

**Important Notes:**
- Include the `#/auth/callback` part (with hash)
- Add all URLs you might use (different ports, localhost variations)
- Supabase will accept redirects to any URL in this list

### Step 2: Enable Google Provider

1. In Supabase Dashboard, go to **Authentication** → **Providers**
2. Find **Google** in the list
3. Click **Enable**
4. Add your Google OAuth credentials:
   - **Client ID** (from Google Cloud Console)
   - **Client Secret** (from Google Cloud Console)

### Step 3: Get Google OAuth Credentials

If you don't have Google OAuth credentials yet:

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select existing one
3. Go to **APIs & Services** → **Credentials**
4. Click **Create Credentials** → **OAuth client ID**
5. Choose **Web application**
6. Add **Authorized redirect URIs**:
   ```
   https://[your-project-ref].supabase.co/auth/v1/callback
   ```
   (Get your project ref from Supabase Dashboard → Settings → API)
7. Copy the **Client ID** and **Client Secret**
8. Paste them into Supabase Dashboard → Authentication → Providers → Google

## 🧪 Testing

1. **Start your dev server:**
   ```bash
   npm run dev
   ```

2. **Navigate to auth page:**
   - Go to: `http://localhost:5173/#/auth/creator` (or printer)

3. **Click "Sign up with Google" or "Sign in with Google"**

4. **Check browser console** for logs:
   - Should see: "Initiating Google OAuth with redirect URL: ..."
   - Should see: "Current URL hash: ..." in callback
   - Should see: "Session found..." when successful

## 🐛 Troubleshooting

### Error: "No session found"

**Possible causes:**
1. **Redirect URL not configured in Supabase**
   - Solution: Add the redirect URL to Supabase Dashboard → Authentication → URL Configuration

2. **Hash routing issue**
   - Check browser console for "Current URL hash" log
   - If hash is empty, Supabase might not be redirecting correctly
   - Make sure redirect URL includes `#/auth/callback`

3. **Google OAuth not enabled**
   - Solution: Enable Google provider in Supabase Dashboard

### Error: "Invalid redirect URL"

- Make sure the redirect URL in Supabase matches exactly what's in the code
- Check that you're using the correct port (5173, 3000, etc.)
- For production, use your actual domain

### Session not persisting

- Check browser console for errors
- Make sure Supabase client is initialized correctly
- Verify environment variables are set:
  - `VITE_SUPABASE_URL`
  - `VITE_SUPABASE_ANON_KEY`

## 📝 Current Redirect URL Format

The code uses this format:
```
http://localhost:5173/#/auth/callback?userType=creator&isSignUp=true
```

Make sure this exact format (with your domain/port) is in Supabase's allowed redirect URLs.

## ✅ Verification Checklist

- [ ] Google provider enabled in Supabase
- [ ] Google OAuth credentials added to Supabase
- [ ] Redirect URLs added to Supabase (with hash `#/auth/callback`)
- [ ] Google Cloud Console redirect URI configured
- [ ] Environment variables set correctly
- [ ] Test sign up with Google
- [ ] Test sign in with Google
- [ ] Check browser console for any errors

## 🚀 After Setup

Once configured, Google authentication should work immediately. No deployment needed - it works in development!

The code will:
1. ✅ Show separate loading state for Google button
2. ✅ Handle OAuth callback properly
3. ✅ Create creator/printer profiles automatically
4. ✅ Redirect to appropriate dashboard

