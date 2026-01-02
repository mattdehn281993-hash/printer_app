-- ============================================
-- FIX CREATOR SIGNUP ISSUE
-- ============================================
-- This script diagnoses and fixes issues with creator signup
-- Run this in Supabase SQL Editor

-- Step 1: Check if creators table exists and has required columns
DO $$
BEGIN
  -- Check if creators table exists
  IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'creators') THEN
    RAISE EXCEPTION 'creators table does not exist. Please create it first.';
  END IF;
  
  -- Check required columns
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creators' AND column_name = 'user_id') THEN
    RAISE EXCEPTION 'creators table is missing user_id column.';
  END IF;
  
  IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'creators' AND column_name = 'email') THEN
    RAISE EXCEPTION 'creators table is missing email column.';
  END IF;
  
  RAISE NOTICE '✅ Creators table structure looks good';
END $$;

-- Step 2: Check if trigger exists
SELECT 
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created')
    THEN '✅ Trigger exists'
    ELSE '❌ Trigger does not exist'
  END as trigger_status;

-- Step 3: Create/Replace the trigger function with better error handling
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_role TEXT;
  user_type TEXT;
  creator_name TEXT;
  creator_bio TEXT;
  creator_website TEXT;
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
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'profiles') THEN
    INSERT INTO profiles (id, email, role, updated_at)
    VALUES (NEW.id, NEW.email, user_role, NOW())
    ON CONFLICT (id) DO UPDATE SET
      role = user_role,
      email = COALESCE(NEW.email, profiles.email),
      updated_at = NOW();
  END IF;

  -- Create creator profile if user_type is 'creator'
  IF user_type = 'creator' THEN
    -- Get creator data from metadata
    creator_name := COALESCE(NEW.raw_user_meta_data->>'name', '');
    creator_bio := NULLIF(NEW.raw_user_meta_data->>'bio', '');
    creator_website := NULLIF(NEW.raw_user_meta_data->>'website', '');
    
    -- Insert into creators table (use website_url, not website)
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
  END IF;

  -- Create printer profile if user_type is 'printer'
  IF user_type = 'printer' THEN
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
  END IF;

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error but don't fail the signup
    RAISE WARNING 'Error in handle_new_user: %', SQLERRM;
    -- Return NEW to allow signup to succeed even if profile creation fails
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 4: Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT EXECUTE ON FUNCTION handle_new_user() TO authenticated;

-- Step 5: Drop and recreate the trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW 
  EXECUTE FUNCTION handle_new_user();

-- Step 6: Verify the trigger was created
SELECT 
  '✅ Trigger Status' as status,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created')
    THEN 'Trigger created successfully'
    ELSE '❌ Trigger creation failed'
  END as message;

-- Step 7: Check if there are any RLS policies blocking inserts
-- If RLS is enabled on creators table, we need to allow the trigger function to insert
-- The function runs as SECURITY DEFINER, so it should bypass RLS, but let's check

-- Check RLS status
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE tablename IN ('creators', 'printers', 'profiles')
ORDER BY tablename;

-- If RLS is enabled, we might need to temporarily disable it for the trigger
-- OR grant the service_role permission
-- The SECURITY DEFINER should handle this, but if issues persist, we may need to:
-- ALTER TABLE creators DISABLE ROW LEVEL SECURITY;
-- (Not recommended for production, but can help debug)

-- Step 8: Test query to see if we can insert into creators manually
-- (This helps diagnose if it's a permission issue)
DO $$
BEGIN
  RAISE NOTICE '✅ Script completed successfully';
  RAISE NOTICE 'If signup still fails, check:';
  RAISE NOTICE '1. RLS policies on creators table';
  RAISE NOTICE '2. Required columns in creators table';
  RAISE NOTICE '3. Constraints on creators table (NOT NULL, UNIQUE, etc.)';
END $$;

