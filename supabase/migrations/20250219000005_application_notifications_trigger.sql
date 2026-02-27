-- Trigger to automatically notify users when application status changes
CREATE OR REPLACE FUNCTION notify_application_status_change()
RETURNS TRIGGER AS $$
DECLARE
  listing_name TEXT;
  owner_name TEXT;
BEGIN
  -- Only proceed if status actually changed
  IF OLD.status IS DISTINCT FROM NEW.status THEN
    -- Get listing and owner details
    SELECT l.property_name, u.full_name
    INTO listing_name, owner_name
    FROM listings l
    JOIN users u ON l.user_id = u.id
    WHERE l.id = NEW.listing_id;

    -- Notify the applicant about status change
    INSERT INTO notifications (user_id, type, title, message, data, navigation_target)
    VALUES (
      NEW.user_id,
      'application_status',
      CASE 
        WHEN NEW.status = 'accepted' THEN 'Application Accepted! 🎉'
        WHEN NEW.status = 'rejected' THEN 'Application Update'
        WHEN NEW.status = 'withdrawn' THEN 'Application Withdrawn'
        ELSE 'Application Status Changed'
      END,
      CASE 
        WHEN NEW.status = 'accepted' THEN 'Congratulations! Your application for ' || listing_name || ' has been accepted.'
        WHEN NEW.status = 'rejected' THEN 'Your application for ' || listing_name || ' has been reviewed.'
        WHEN NEW.status = 'withdrawn' THEN 'Your application for ' || listing_name || ' has been withdrawn.'
        ELSE 'Your application status has been updated to: ' || NEW.status
      END,
      jsonb_build_object(
        'application_id', NEW.id,
        'listing_id', NEW.listing_id,
        'status', NEW.status,
        'property_name', listing_name
      ),
      'application_detail'
    );

    -- If accepted, also notify the owner
    IF NEW.status = 'accepted' THEN
      INSERT INTO notifications (user_id, type, title, message, data, navigation_target)
      SELECT 
        l.user_id,
        'application',
        'Application Accepted',
        'You accepted the application from ' || u.full_name || ' for ' || l.property_name,
        jsonb_build_object(
          'application_id', NEW.id,
          'listing_id', NEW.listing_id,
          'applicant_name', u.full_name
        ),
        'applications_list'
      FROM listings l
      JOIN users u ON u.id = NEW.user_id
      WHERE l.id = NEW.listing_id;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger
DROP TRIGGER IF EXISTS on_application_status_change ON applications;
CREATE TRIGGER on_application_status_change
  AFTER UPDATE OF status ON applications
  FOR EACH ROW
  EXECUTE FUNCTION notify_application_status_change();

-- Trigger to notify landlord when new application is submitted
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

  -- Notify the property owner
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

-- Create trigger for new applications
DROP TRIGGER IF EXISTS on_new_application ON applications;
CREATE TRIGGER on_new_application
  AFTER INSERT ON applications
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_application();

-- Trigger to notify both parties when a new message is sent
CREATE OR REPLACE FUNCTION notify_new_message()
RETURNS TRIGGER AS $$
DECLARE
  recipient_id UUID;
  sender_name TEXT;
  property_name TEXT;
BEGIN
  -- Get sender name
  SELECT full_name INTO sender_name
  FROM users WHERE id = NEW.sender_id;

  -- Get recipient (the other person in the chat room)
  SELECT 
    CASE 
      WHEN cr.owner_id = NEW.sender_id THEN cr.applicant_id
      ELSE cr.owner_id
    END,
    l.property_name
  INTO recipient_id, property_name
  FROM chat_rooms cr
  JOIN applications a ON a.id = cr.application_id
  JOIN listings l ON l.id = a.listing_id
  WHERE cr.id = NEW.chat_room_id;

  -- Create notification for recipient
  INSERT INTO notifications (user_id, type, title, message, data, navigation_target)
  VALUES (
    recipient_id,
    'message',
    'New Message from ' || sender_name,
    LEFT(NEW.content, 100) || CASE WHEN LENGTH(NEW.content) > 100 THEN '...' ELSE '' END,
    jsonb_build_object(
      'message_id', NEW.id,
      'chat_room_id', NEW.chat_room_id,
      'sender_id', NEW.sender_id,
      'property_name', property_name
    ),
    'chat_room'
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger for new messages
DROP TRIGGER IF EXISTS on_new_message ON messages;
CREATE TRIGGER on_new_message
  AFTER INSERT ON messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_message();
