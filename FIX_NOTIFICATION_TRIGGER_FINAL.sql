-- ============================================
-- FINAL FIX: Make trigger work with RLS
-- ============================================

-- Drop and recreate the function with proper security settings
DROP FUNCTION IF EXISTS notify_new_application() CASCADE;

CREATE OR REPLACE FUNCTION notify_new_application()
RETURNS TRIGGER 
SECURITY DEFINER -- Run with function owner's privileges
SET search_path = public -- Ensure we're using the public schema
LANGUAGE plpgsql
AS $$
DECLARE
  listing_name TEXT;
  applicant_name TEXT;
  owner_id UUID;
BEGIN
  -- Get listing and applicant details
  SELECT l.property_name, l.user_id, u.full_name
  INTO listing_name, owner_id, applicant_name
  FROM listings l
  JOIN users u ON u.id = NEW.user_id
  WHERE l.id = NEW.listing_id;

  -- Only proceed if we found the data
  IF owner_id IS NOT NULL THEN
    -- Insert notification for the landlord
    INSERT INTO notifications (user_id, type, title, message, data, navigation_target)
    VALUES (
      owner_id,
      'application',
      'New Application Received! 📋',
      applicant_name || ' has applied for ' || listing_name,
      jsonb_build_object(
        'application_id', NEW.id,
        'listing_id', NEW.listing_id,
        'applicant_name', applicant_name,
        'property_name', listing_name
      ),
      'applications_list'
    );
  END IF;

  RETURN NEW;
EXCEPTION WHEN OTHERS THEN
  -- Don't fail the application insert if notification fails
  RAISE WARNING 'Failed to create notification: %', SQLERRM;
  RETURN NEW;
END;
$$;

-- Recreate the trigger
DROP TRIGGER IF EXISTS on_new_application ON applications;

CREATE TRIGGER on_new_application
  AFTER INSERT ON applications
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_application();

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION notify_new_application() TO authenticated;
GRANT EXECUTE ON FUNCTION notify_new_application() TO anon;
GRANT EXECUTE ON FUNCTION notify_new_application() TO service_role;

-- Verify trigger is created
SELECT 
  t.tgname as trigger_name,
  t.tgrelid::regclass as table_name,
  t.tgenabled as enabled,
  pg_get_triggerdef(t.oid) as definition
FROM pg_trigger t
WHERE t.tgname = 'on_new_application';
