# API Integration Guide

This guide explains how to complete the API integration and switch from mock data to your real backend.

## ✅ What's Been Implemented

1. **API Client** (`utils/apiClient.ts`) - HTTP client with authentication
2. **API Service** (`services/api.ts`) - Real API calls matching backend endpoints
3. **Auth Utilities** (`utils/auth.ts`) - Token management
4. **Supabase Client** (`services/supabase.ts`) - Placeholder for Supabase auth
5. **Updated Types** (`types.ts`) - Matches backend API response formats

## 📋 Next Steps

### 1. Install Supabase Client

```bash
npm install @supabase/supabase-js
```

### 2. Configure Environment Variables

Create a `.env.local` file in the project root:

```env
# Backend API base URL
VITE_API_BASE_URL=http://localhost:4000

# Supabase Configuration
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key-here
```

### 3. Complete Supabase Authentication

Update `services/supabase.ts` to use the actual Supabase client:

```typescript
import { createClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_ANON_KEY } from '../utils/config';
import { setAuthToken, removeAuthToken, setUserType } from '../utils/auth';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const signInWithEmail = async (
  email: string,
  password: string,
  userType: 'creator' | 'printer'
): Promise<{ error: Error | null }> => {
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { error };
  }

  if (data.session) {
    setAuthToken(data.session.access_token);
    setUserType(userType);
  }

  return { error: null };
};

// Update other methods similarly...
```

### 4. Replace mockApi with api in Components

Update all components to use `api` instead of `mockApi`:

**Before:**
```typescript
import { mockApi } from '../services/mockApi';
```

**After:**
```typescript
import { api } from '../services/api';
```

Then replace all `mockApi.` calls with `api.` calls.

### 5. Update Authentication Flow

The authentication flow needs to be updated to use Supabase:

1. **AuthPage.tsx** - Update to use Supabase sign in/sign up
2. **App.tsx** - Update `checkAuth` to use Supabase session
3. **Header components** - Update logout to use Supabase sign out

### 6. Update Components

Files that need to be updated:
- `App.tsx` - Replace `mockApi.checkAuth()` with `api.checkAuth()`
- `pages/AuthPage.tsx` - Use Supabase auth instead of mockApi
- `pages/DashboardPage.tsx` - Replace `mockApi` with `api`
- `pages/CreatePackPage.tsx` - Replace `mockApi` with `api`
- `pages/PackDetailsPage.tsx` - Replace `mockApi` with `api`
- `pages/AddTemplatePage.tsx` - Replace `mockApi` with `api`
- `pages/PrinterDashboardPage.tsx` - Replace `mockApi` with `api`
- `pages/PrinterSettingsPage.tsx` - Replace `mockApi` with `api`
- `components/Layout.tsx` - Replace `mockApi` with `api`
- `components/PrinterLayout.tsx` - Replace `mockApi` with `api`
- `components/Header.tsx` - Replace `mockApi` with `api`
- `components/PrinterHeader.tsx` - Replace `mockApi` with `api`

## 🔄 Migration Pattern

### Authentication Migration

**Old (mockApi):**
```typescript
await mockApi.creatorLogin(email, password);
```

**New (Supabase + api):**
```typescript
import { signInWithEmail } from '../services/supabase';

const { error } = await signInWithEmail(email, password, 'creator');
if (error) throw error;
```

### API Calls Migration

**Old:**
```typescript
const packs = await mockApi.getCreatorPacks();
```

**New:**
```typescript
const packs = await api.getCreatorPacks();
```

The API methods have the same signatures, so the migration is straightforward!

## ⚠️ Important Notes

1. **Token Management**: The API client automatically includes the Supabase access token in the `Authorization` header
2. **Error Handling**: API errors are automatically handled and converted to user-friendly messages
3. **Data Normalization**: The API service automatically normalizes backend responses (e.g., lowercase gender → capitalized)
4. **Image Uploads**: Template image uploads use FormData and are handled automatically

## 🧪 Testing

1. Start your backend server
2. Ensure Supabase is configured
3. Test authentication flow
4. Test each feature (packs, templates, jobs, etc.)
5. Verify error handling works correctly

## 📝 Backend Requirements

Make sure your backend:
- Accepts requests with `Authorization: Bearer {token}` header
- Returns responses in the format specified in `API_RESPONSE_REQUIREMENTS.md`
- Handles CORS for your frontend origin
- Validates Supabase JWT tokens

## 🐛 Troubleshooting

### "Authentication required" errors
- Check that Supabase token is being set correctly
- Verify backend is validating Supabase tokens
- Check CORS configuration

### "Network error" or "Failed to fetch"
- Verify `VITE_API_BASE_URL` is correct
- Check backend server is running
- Verify CORS is configured on backend

### Data format mismatches
- Check API response format matches `API_RESPONSE_REQUIREMENTS.md`
- Verify normalization logic in `services/api.ts`

## 📚 Additional Resources

- `BACKEND_API_DOCUMENTATION.md` - Full API reference
- `API_RESPONSE_REQUIREMENTS.md` - Response format requirements
- `PROJECT_REVIEW.md` - Project overview and completion status

