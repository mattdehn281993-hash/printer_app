-- ============================================
-- SIMPLE VERSION: UPDATE PROFILES ROLE ON SIGNUP
-- ============================================
-- This is a simpler version that just updates the role in profiles table
-- Use this if profiles table already has records and you just need to update roles

-- Drop existing trigger
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create/update the function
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

  -- Update or insert profiles table role
  -- This assumes profiles table exists with id, email, and role columns
  INSERT INTO profiles (id, email, role, updated_at)
  VALUES (NEW.id, NEW.email, user_role, NOW())
  ON CONFLICT (id) DO UPDATE SET
    role = user_role,
    email = COALESCE(NEW.email, profiles.email),
    updated_at = NOW();

  -- Also create entries in creators/printers tables if they exist
  IF user_type = 'creator' AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'creators') THEN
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
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  IF user_type = 'printer' AND EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'printers') THEN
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
    ON CONFLICT (user_id) DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();

-- Verify
SELECT 
  '✅ Trigger Status' as status,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created')
    THEN 'Trigger created successfully'
    ELSE 'Trigger creation failed'
  END as message;

