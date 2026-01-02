# Create Pack Flow Restructure

## Changes Made

### 1. Fixed `occasion_id` Type Issue
- Created migration: `supabase/fix_occasion_id_type.sql`
- Converts `occasion_id` from TEXT to UUID
- **IMPORTANT**: Run this migration first before using the app

### 2. Restructured CreatePackPage Flow

**Before:**
- Single form that created pack + template together
- All fields on one page

**After:**
- **Step 1**: Select existing pack OR create new pack
  - Toggle between "Select Existing Pack" and "Create New Pack"
  - If selecting: Choose from existing packs
  - If creating: Fill occasion, gender, pack name/description, then create
- **Step 2**: Add template details (only shown after pack is selected/created)
  - Template form appears below once pack is selected
  - Can add multiple templates to the same pack

## How It Works Now

1. **Select/Create Pack Section:**
   - User chooses to either:
     - Select from existing packs (dropdown)
     - Create a new pack (form with occasion, gender, name, description)
   - Once pack is selected/created, it's shown with details

2. **Add Template Section:**
   - Only appears after a pack is selected
   - User fills in template details (name, prompt, image, etc.)
   - Saves template to the selected pack

## Migration Required

**Run this in Supabase SQL Editor:**
```sql
-- File: supabase/fix_occasion_id_type.sql
```

This will:
- Check for invalid UUID values
- Drop the old TEXT column
- Add new UUID column with foreign key constraint

## Benefits

- ✅ Matches the other app's structure
- ✅ Can add multiple templates to existing packs
- ✅ Clearer separation of pack vs template creation
- ✅ Better UX with step-by-step flow

