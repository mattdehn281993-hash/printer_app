-- ============================================
-- UPDATE PROFILES ROLE ON USER SIGNUP
-- ============================================
-- This updates the existing trigger to set the role in profiles table
-- when a user signs up as creator or printer

-- First, drop the existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Update the function to handle profiles table role update
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
DECLARE
  user_role TEXT;
  user_type TEXT;
BEGIN
  -- Get user_type from metadata
  user_type := NEW.raw_user_meta_data->>'user_type';
  
  -- Determine role based on user_type
  IF user_type = 'creator' THEN
    user_role := 'creator';
  ELSIF user_type = 'printer' THEN
    user_role := 'printer';
  ELSE
    user_role := 'user'; -- Default role
  END IF;

  -- Update profiles table role if it exists
  -- Check if profiles table exists and has a role column
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_name = 'profiles'
  ) AND EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'role'
  ) THEN
    -- Check if profile already exists
    IF EXISTS (SELECT 1 FROM profiles WHERE id = NEW.id) THEN
      -- Update existing profile
      UPDATE profiles 
      SET 
        role = user_role,
        email = COALESCE(NEW.email, email),
        updated_at = NOW()
      WHERE id = NEW.id;
    ELSE
      -- Insert new profile
      -- Handle different possible column combinations
      IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'name') THEN
        INSERT INTO profiles (id, email, name, role, updated_at)
        VALUES (
          NEW.id, 
          NEW.email, 
          COALESCE(NEW.raw_user_meta_data->>'name', NEW.raw_user_meta_data->>'business_name', ''),
          user_role, 
          NOW()
        );
      ELSE
        INSERT INTO profiles (id, email, role, updated_at)
        VALUES (NEW.id, NEW.email, user_role, NOW());
      END IF;
    END IF;
  END IF;

  -- Create creator profile if user_type is 'creator'
  IF user_type = 'creator' THEN
    -- Check if creators table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'creators') THEN
      INSERT INTO creators (user_id, name, email, bio, website_url, approval_status, is_approved, created_at)
      VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'name', ''),
        NEW.email,
        NULLIF(NEW.raw_user_meta_data->>'bio', ''),
        NULLIF(NEW.raw_user_meta_data->>'website', ''),
        'pending',
        false,
        NOW()
      )
      ON CONFLICT (user_id) DO NOTHING; -- Don't error if already exists
    END IF;
  END IF;

  -- Create printer profile if user_type is 'printer'
  IF user_type = 'printer' THEN
    -- Check if printers table exists
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'printers') THEN
      INSERT INTO printers (user_id, business_name, email, phone, cities_served, approval_status, is_approved, is_active, created_at)
      VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'business_name', ''),
        NEW.email,
        NULLIF(NEW.raw_user_meta_data->>'phone', ''),
        COALESCE(NEW.raw_user_meta_data->>'cities_served', ''),
        'pending',
        false,
        false,
        NOW()
      )
      ON CONFLICT (user_id) DO NOTHING; -- Don't error if already exists
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Grant necessary permissions
GRANT USAGE ON SCHEMA public TO authenticated;
GRANT SELECT, INSERT, UPDATE ON profiles TO authenticated;
GRANT SELECT, INSERT, UPDATE ON creators TO authenticated;
GRANT SELECT, INSERT, UPDATE ON printers TO authenticated;

-- Verify the trigger was created
SELECT 
  'Trigger Status' as check_type,
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM pg_trigger 
      WHERE tgname = 'on_auth_user_created'
    ) THEN '✅ Trigger created successfully'
    ELSE '❌ Trigger creation failed'
  END as status;

