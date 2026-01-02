-- ============================================
-- FIX SIGNUP TRIGGER - HANDLES VARIOUS TABLE STRUCTURES
-- ============================================
-- This version is more flexible and handles different table structures

-- Step 1: Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Step 2: Create flexible trigger function
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_role TEXT;
  user_type TEXT;
  creator_name TEXT;
  creator_bio TEXT;
  creator_website TEXT;
  creator_id UUID;
  printer_id UUID;
BEGIN
  -- Get user_type from metadata
  user_type := COALESCE(NEW.raw_user_meta_data->>'user_type', 'user');
  
  -- Determine role based on user_type
  IF user_type = 'creator' THEN
    user_role := 'creator';
  ELSIF user_type = 'printer' THEN
    user_role := 'printer';
  ELSE
    user_role := 'user';
  END IF;

  -- Handle profiles table (if it exists)
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') THEN
    -- Check what columns exist in profiles
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'role') THEN
      INSERT INTO profiles (id, email, role, updated_at)
      VALUES (NEW.id, NEW.email, user_role, NOW())
      ON CONFLICT (id) DO UPDATE SET
        role = user_role,
        email = COALESCE(NEW.email, profiles.email),
        updated_at = NOW();
    ELSE
      -- Profiles table exists but no role column - just insert/update email
      INSERT INTO profiles (id, email, updated_at)
      VALUES (NEW.id, NEW.email, NOW())
      ON CONFLICT (id) DO UPDATE SET
        email = COALESCE(NEW.email, profiles.email),
        updated_at = NOW();
    END IF;
  END IF;

  -- Create creator profile if user_type is 'creator'
  IF user_type = 'creator' AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'creators') THEN
    -- Get creator data from metadata
    creator_name := COALESCE(NEW.raw_user_meta_data->>'name', '');
    creator_bio := NULLIF(NEW.raw_user_meta_data->>'bio', '');
    creator_website := NULLIF(NEW.raw_user_meta_data->>'website', '');
    
    -- Check if user_id column exists (it might be named differently)
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creators' AND column_name = 'user_id') THEN
      -- Insert with user_id
      INSERT INTO creators (
        user_id, 
        name, 
        email, 
        bio, 
        website_url, 
        approval_status, 
        is_approved, 
        created_at
      )
      VALUES (
        NEW.id,
        creator_name,
        COALESCE(NEW.email, ''),
        creator_bio,
        creator_website,
        'pending',
        false,
        NOW()
      )
      ON CONFLICT (user_id) DO UPDATE SET
        name = COALESCE(EXCLUDED.name, creators.name),
        email = COALESCE(EXCLUDED.email, creators.email),
        bio = COALESCE(EXCLUDED.bio, creators.bio),
        website_url = COALESCE(EXCLUDED.website_url, creators.website_url),
        updated_at = NOW();
    ELSE
      -- Try without user_id (maybe it's not required or named differently)
      INSERT INTO creators (
        name, 
        email, 
        bio, 
        website_url, 
        approval_status, 
        is_approved, 
        created_at
      )
      VALUES (
        creator_name,
        COALESCE(NEW.email, ''),
        creator_bio,
        creator_website,
        'pending',
        false,
        NOW()
      )
      ON CONFLICT DO NOTHING; -- Don't fail if conflict
    END IF;
  END IF;

  -- Create printer profile if user_type is 'printer'
  IF user_type = 'printer' AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'printers') THEN
    -- Check if user_id column exists
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'printers' AND column_name = 'user_id') THEN
      INSERT INTO printers (
        user_id, 
        business_name, 
        email, 
        phone, 
        cities_served, 
        approval_status, 
        is_approved, 
        is_active, 
        created_at
      )
      VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'business_name', ''),
        COALESCE(NEW.email, ''),
        NULLIF(NEW.raw_user_meta_data->>'phone', ''),
        COALESCE(NEW.raw_user_meta_data->>'cities_served', ''),
        'pending',
        false,
        false,
        NOW()
      )
      ON CONFLICT (user_id) DO UPDATE SET
        business_name = COALESCE(EXCLUDED.business_name, printers.business_name),
        email = COALESCE(EXCLUDED.email, printers.email),
        phone = COALESCE(EXCLUDED.phone, printers.phone),
        cities_served = COALESCE(EXCLUDED.cities_served, printers.cities_served),
        updated_at = NOW();
    ELSE
      -- Try without user_id
      INSERT INTO printers (
        business_name, 
        email, 
        phone, 
        cities_served, 
        approval_status, 
        is_approved, 
        is_active, 
        created_at
      )
      VALUES (
        COALESCE(NEW.raw_user_meta_data->>'business_name', ''),
        COALESCE(NEW.email, ''),
        NULLIF(NEW.raw_user_meta_data->>'phone', ''),
        COALESCE(NEW.raw_user_meta_data->>'cities_served', ''),
        'pending',
        false,
        false,
        NOW()
      )
      ON CONFLICT DO NOTHING;
    END IF;
  END IF;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error but don't fail the signup
    RAISE WARNING 'Error in handle_new_user: %, SQLSTATE: %', SQLERRM, SQLSTATE;
    -- Return NEW to allow signup to succeed even if profile creation fails
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 3: Recreate the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW 
  EXECUTE FUNCTION handle_new_user();

-- Step 4: Grant permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION handle_new_user() TO authenticated;

-- Step 5: Verify
SELECT 
  '✅ Trigger Status' as status,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created')
    THEN 'Trigger created successfully'
    ELSE '❌ Trigger creation failed'
  END as message;

-- Step 6: Show what we're working with
SELECT 
  'Creators Table Columns' as info,
  string_agg(column_name || ' (' || data_type || ')', ', ' ORDER BY ordinal_position) as columns
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'creators';

SELECT 
  'Printers Table Columns' as info,
  string_agg(column_name || ' (' || data_type || ')', ', ' ORDER BY ordinal_position) as columns
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'printers';

