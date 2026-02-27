-- Fix the trigger function with better error handling and logging

CREATE OR REPLACE FUNCTION notify_new_application()
RETURNS TRIGGER AS $$
DECLARE
  listing_name TEXT;
  applicant_name TEXT;
  owner_id UUID;
BEGIN
  -- Log that trigger was called
  RAISE NOTICE 'Trigger notify_new_application called for application %', NEW.id;
  
  -- Get listing, applicant, and owner details
  BEGIN
    SELECT l.property_name, l.user_id, u.full_name
    INTO listing_name, owner_id, applicant_name
    FROM listings l
    JOIN users u ON u.id = NEW.user_id
    WHERE l.id = NEW.listing_id;
    
    -- Check if we got the data
    IF owner_id IS NULL THEN
      RAISE NOTICE 'Could not find listing or owner for listing_id: %', NEW.listing_id;
      RETURN NEW;
    END IF;
    
    RAISE NOTICE 'Found listing: %, owner: %, applicant: %', listing_name, owner_id, applicant_name;
    
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Error getting listing details: %', SQLERRM;
    RETURN NEW;
  END;

  -- Notify the property owner (landlord)
  BEGIN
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
    
    RAISE NOTICE 'Notification created successfully for user %', owner_id;
    
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Error creating notification: %', SQLERRM;
    RETURN NEW;
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the trigger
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
