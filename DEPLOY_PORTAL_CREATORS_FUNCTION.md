# Deploy portal-creators Edge Function

## 🔴 Current Issue
The `portal-creators` function is failing with:
```
Module not found: file:///Users/HP/Downloads/fotostudio-ai-portal%20%281%29/supabase/functions/_shared/cors.ts
```

## ✅ Fix Applied
- Created `supabase/functions/portal-creators/_shared/cors.ts`
- Created `supabase/functions/portal-creators/_shared/deno.d.ts`
- Updated imports to use local `./_shared/` instead of `../_shared/`
- Improved CORS handling to match working `portal-printers` function

## 🚀 Deployment Steps

### Option 1: Using Supabase CLI (Recommended)

1. **Install Supabase CLI** (if not already installed):
   ```bash
   npm install -g supabase
   ```

2. **Login to Supabase**:
   ```bash
   supabase login
   ```

3. **Link to your project**:
   ```bash
   supabase link --project-ref dfnedzznfrilmmknnyff
   ```

4. **Deploy the function**:
   ```bash
   cd supabase/functions/portal-creators
   supabase functions deploy portal-creators
   ```

   Or from project root:
   ```bash
   supabase functions deploy portal-creators --project-ref dfnedzznfrilmmknnyff
   ```

### Option 2: Using Supabase Dashboard

1. **Go to Supabase Dashboard**:
   - https://supabase.com/dashboard/project/dfnedzznfrilmmknnyff/functions

2. **Delete old function** (if needed):
   - Click on `portal-creators`
   - Go to Settings
   - Delete the function

3. **Create/Deploy new function**:
   - Click "New Function"
   - Name: `portal-creators`
   - **Important**: You need to upload the entire folder structure:
     - `index.ts`
     - `_shared/cors.ts`
     - `_shared/deno.d.ts`
     - `deno.json`

4. **Or use Supabase CLI from Dashboard**:
   - Some dashboards have a "Deploy from CLI" option
   - Copy the deployment command shown

### Option 3: Manual Zip Upload

1. **Create a zip file** with this structure:
   ```
   portal-creators/
   ├── index.ts
   ├── deno.json
   └── _shared/
       ├── cors.ts
       └── deno.d.ts
   ```

2. **Upload via Dashboard**:
   - Go to Edge Functions
   - Upload the zip file

## ✅ Verification

After deployment, check:

1. **Function Logs**:
   - Go to Dashboard → Edge Functions → portal-creators → Logs
   - Should see: "OPTIONS preflight request received from origin: ..."

2. **Test the endpoint**:
   - Try accessing marketing templates page
   - Should work without CORS errors

## 📝 Notes

- **JWT Verification**: Make sure it's still OFF in function settings
- **CORS**: The function now handles CORS properly with Origin-based headers
- **File Structure**: All shared files are now local to the function (required by Supabase)

## 🐛 If Still Not Working

1. Check function logs for errors
2. Verify all files are in the deployment
3. Make sure `_shared` folder is included
4. Check that imports use `./_shared/` not `../_shared/`

