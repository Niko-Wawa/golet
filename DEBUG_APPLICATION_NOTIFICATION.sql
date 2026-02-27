-- ============================================
-- DEBUG: Why landlord isn't getting notifications
-- ============================================
-- Run each query separately to debug

-- 1. Check if applications are being created
SELECT 
  id,
  listing_id,
  user_id,
  status,
  applied_at,
  created_at
FROM applications
ORDER BY created_at DESC
LIMIT 5;

-- 2. Check if the listing exists and has an owner
SELECT 
  a.id as application_id,
  a.listing_id,
  a.user_id as applicant_id,
  l.property_name,
  l.user_id as owner_id,
  u.full_name as applicant_name
FROM applications a
JOIN listings l ON l.id = a.listing_id
JOIN users u ON u.id = a.user_id
ORDER BY a.created_at DESC
LIMIT 5;

-- 3. Check if notifications are being created for the owner
SELECT 
  n.id,
  n.user_id,
  n.type,
  n.title,
  n.message,
  n.created_at,
  u.full_name as recipient_name
FROM notifications n
JOIN users u ON u.id = n.user_id
WHERE n.type = 'application'
ORDER BY n.created_at DESC
LIMIT 10;

-- 4. Check the trigger function exists and is correct
SELECT 
  proname as function_name,
  prosrc as function_body
FROM pg_proc
WHERE proname = 'notify_new_application';

-- 5. Check the trigger is attached and enabled
SELECT 
  tgname as trigger_name,
  tgrelid::regclass as table_name,
  tgenabled as enabled,
  tgtype,
  pg_get_triggerdef(oid) as trigger_definition
FROM pg_trigger 
WHERE tgname = 'on_new_application';

-- 6. Test the function manually with a recent application
-- Replace the application_id below with a real one from query #1
DO $$
DECLARE
  test_app applications%ROWTYPE;
  listing_name TEXT;
  applicant_name TEXT;
  owner_id UUID;
BEGIN
  -- Get the most recent application
  SELECT * INTO test_app
  FROM applications
  ORDER BY created_at DESC
  LIMIT 1;
  
  -- Get listing and user details
  SELECT l.property_name, l.user_id, u.full_name
  INTO listing_name, owner_id, applicant_name
  FROM listings l
  JOIN users u ON u.id = test_app.user_id
  WHERE l.id = test_app.listing_id;
  
  RAISE NOTICE 'Application ID: %', test_app.id;
  RAISE NOTICE 'Listing: %', listing_name;
  RAISE NOTICE 'Owner ID: %', owner_id;
  RAISE NOTICE 'Applicant: %', applicant_name;
  
  -- Try to insert notification
  INSERT INTO notifications (user_id, type, title, message, data, navigation_target)
  VALUES (
    owner_id,
    'application',
    'TEST: New Application Received! 📋',
    applicant_name || ' has applied for ' || listing_name,
    jsonb_build_object(
      'application_id', test_app.id,
      'listing_id', test_app.listing_id,
      'applicant_name', applicant_name,
      'property_name', listing_name
    ),
    'applications_list'
  );
  
  RAISE NOTICE 'Notification inserted successfully!';
END $$;

-- 7. Check if the test notification was created
SELECT 
  n.id,
  n.user_id,
  n.type,
  n.title,
  n.message,
  n.created_at,
  u.full_name as recipient_name
FROM notifications n
JOIN users u ON u.id = n.user_id
WHERE n.title LIKE 'TEST:%'
ORDER BY n.created_at DESC
LIMIT 5;
