-- ============================================
-- FIX: Landlord not receiving application notifications
-- ============================================
-- Run this entire script in Supabase Dashboard > SQL Editor
-- This will create the trigger to notify landlords when tenants apply

-- Create the function that sends notification to landlord
CREATE OR REPLACE FUNCTION notify_new_application()
RETURNS TRIGGER AS $$
DECLARE
  listing_name TEXT;
  applicant_name TEXT;
  owner_id UUID;
BEGIN
  -- Get listing, applicant, and owner details
  SELECT l.property_name, l.user_id, u.full_name
  INTO listing_name, owner_id, applicant_name
  FROM listings l
  JOIN users u ON u.id = NEW.user_id
  WHERE l.id = NEW.listing_id;

  -- Notify the property owner (landlord)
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

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop the trigger if it exists and create it
DROP TRIGGER IF EXISTS on_new_application ON applications;

CREATE TRIGGER on_new_application
  AFTER INSERT ON applications
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_application();

-- Verify the trigger was created
SELECT 
  tgname as trigger_name,
  tgrelid::regclass as table_name,
  tgenabled as enabled
FROM pg_trigger 
WHERE tgname = 'on_new_application';
