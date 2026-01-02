-- ============================================
-- FIX SIGNUP TRIGGER - EXACT STRUCTURE MATCH
-- ============================================
-- Based on actual table structure from database

-- Step 1: Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Step 2: Create trigger function matching exact table structure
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

  -- Handle profiles table (if it exists) - optional
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'profiles') THEN
    BEGIN
      IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'profiles' AND column_name = 'role') THEN
        INSERT INTO profiles (id, email, role, updated_at)
        VALUES (NEW.id, NEW.email, user_role, NOW())
        ON CONFLICT (id) DO UPDATE SET
          role = user_role,
          email = COALESCE(NEW.email, profiles.email),
          updated_at = NOW();
      ELSE
        INSERT INTO profiles (id, email, updated_at)
        VALUES (NEW.id, NEW.email, NOW())
        ON CONFLICT (id) DO UPDATE SET
          email = COALESCE(NEW.email, profiles.email),
          updated_at = NOW();
      END IF;
    EXCEPTION
      WHEN OTHERS THEN
        -- Ignore errors in profiles table - not critical
        RAISE WARNING 'Could not update profiles table: %', SQLERRM;
    END;
  END IF;

  -- Create creator profile if user_type is 'creator'
  IF user_type = 'creator' THEN
    BEGIN
      -- Get creator data from metadata
      creator_name := COALESCE(NEW.raw_user_meta_data->>'name', '');
      creator_bio := NULLIF(NEW.raw_user_meta_data->>'bio', '');
      creator_website := NULLIF(NEW.raw_user_meta_data->>'website', '');
      
      -- Validate required fields
      IF creator_name = '' THEN
        RAISE WARNING 'Creator name is empty, using email as name';
        creator_name := COALESCE(NEW.email, 'Unknown');
      END IF;
      
      -- Insert into creators table (matching exact structure)
      INSERT INTO creators (
        user_id,           -- nullable
        name,              -- NOT NULL
        email,             -- NOT NULL
        bio,               -- nullable
        website_url,       -- nullable
        approval_status,   -- has default 'pending'
        is_approved,       -- has default false
        created_at,        -- has default now()
        updated_at         -- has default now()
      )
      VALUES (
        NEW.id,
        creator_name,
        COALESCE(NEW.email, ''),
        creator_bio,
        creator_website,
        'pending',
        false,
        NOW(),
        NOW()
      )
      ON CONFLICT (user_id) DO UPDATE SET
        name = COALESCE(EXCLUDED.name, creators.name),
        email = COALESCE(EXCLUDED.email, creators.email),
        bio = COALESCE(EXCLUDED.bio, creators.bio),
        website_url = COALESCE(EXCLUDED.website_url, creators.website_url),
        updated_at = NOW();
        
    EXCEPTION
      WHEN OTHERS THEN
        -- Log error but don't fail signup
        RAISE WARNING 'Error creating creator profile: %, SQLSTATE: %', SQLERRM, SQLSTATE;
        -- Continue - signup should succeed even if profile creation fails
    END;
  END IF;

  -- Create printer profile if user_type is 'printer'
  IF user_type = 'printer' THEN
    BEGIN
      -- Insert into printers table (matching exact structure)
      INSERT INTO printers (
        user_id,              -- nullable
        business_name,        -- NOT NULL
        email,                -- NOT NULL
        phone,                -- nullable
        cities_served,        -- nullable (ARRAY)
        is_active,            -- has default true
        approval_status,      -- has default 'pending'
        is_approved,          -- has default false
        created_at,           -- has default now()
        updated_at,           -- has default now()
        base_price_per_sqft,  -- has default 0
        print_sizes,          -- has default jsonb
        offers,               -- nullable
        settings              -- has default jsonb
      )
      VALUES (
        NEW.id,
        COALESCE(NEW.raw_user_meta_data->>'business_name', ''),
        COALESCE(NEW.email, ''),
        NULLIF(NEW.raw_user_meta_data->>'phone', ''),
        CASE 
          WHEN NEW.raw_user_meta_data->>'cities_served' IS NOT NULL 
          THEN string_to_array(NEW.raw_user_meta_data->>'cities_served', ',')
          ELSE NULL
        END,
        false,  -- is_active default
        'pending',
        false,
        NOW(),
        NOW(),
        0,  -- base_price_per_sqft default
        '["12x12", "16x16", "24x24"]'::jsonb,  -- print_sizes default
        NULL,  -- offers
        '{}'::jsonb  -- settings default
      )
      ON CONFLICT (user_id) DO UPDATE SET
        business_name = COALESCE(EXCLUDED.business_name, printers.business_name),
        email = COALESCE(EXCLUDED.email, printers.email),
        phone = COALESCE(EXCLUDED.phone, printers.phone),
        cities_served = COALESCE(EXCLUDED.cities_served, printers.cities_served),
        updated_at = NOW();
        
    EXCEPTION
      WHEN OTHERS THEN
        -- Log error but don't fail signup
        RAISE WARNING 'Error creating printer profile: %, SQLSTATE: %', SQLERRM, SQLSTATE;
        -- Continue - signup should succeed even if profile creation fails
    END;
  END IF;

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

-- Step 5: Verify trigger was created
SELECT 
  '✅ Trigger Status' as status,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'on_auth_user_created')
    THEN 'Trigger created successfully'
    ELSE '❌ Trigger creation failed'
  END as message;

-- Step 6: Check for unique constraints on user_id
SELECT 
  tc.constraint_name,
  tc.table_name,
  kcu.column_name,
  tc.constraint_type
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
    AND tc.table_schema = kcu.table_schema
WHERE tc.table_schema = 'public'
  AND (tc.table_name = 'creators' OR tc.table_name = 'printers')
  AND tc.constraint_type IN ('UNIQUE', 'PRIMARY KEY')
ORDER BY tc.table_name, tc.constraint_type;

-- Note: If user_id has a UNIQUE constraint, the ON CONFLICT will work
-- If it doesn't, we might get duplicate key errors

