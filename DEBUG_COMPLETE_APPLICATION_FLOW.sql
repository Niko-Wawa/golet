-- ============================================
-- COMPLETE DEBUG: Application & Notification Flow
-- ============================================
-- Run each section after a tenant applies to a property

-- SECTION 1: Check recent applications
SELECT 
  a.id as application_id,
  a.listing_id,
  a.user_id as tenant_id,
  a.status,
  a.created_at,
  l.property_name,
  l.user_id as landlord_id,
  tenant.full_name as tenant_name,
  tenant.email as tenant_email,
  landlord.full_name as landlord_name,
  landlord.email as landlord_email
FROM applications a
JOIN listings l ON l.id = a.listing_id
JOIN users tenant ON tenant.id = a.user_id
JOIN users landlord ON landlord.id = l.user_id
ORDER BY a.created_at DESC
LIMIT 5;

-- SECTION 2: Check chat rooms for recent applications
SELECT 
  cr.id as chat_room_id,
  cr.application_id,
  cr.owner_id as landlord_id,
  cr.applicant_id as tenant_id,
  cr.created_at,
  owner.full_name as landlord_name,
  applicant.full_name as tenant_name,
  a.listing_id,
  l.property_name
FROM chat_rooms cr
JOIN users owner ON owner.id = cr.owner_id
JOIN users applicant ON applicant.id = cr.applicant_id
JOIN applications a ON a.id = cr.application_id
JOIN listings l ON l.id = a.listing_id
ORDER BY cr.created_at DESC
LIMIT 5;

-- SECTION 3: Check ALL notifications (not just application type)
SELECT 
  n.id,
  n.user_id,
  n.type,
  n.title,
  n.message,
  n.created_at,
  u.full_name as recipient_name,
  u.email as recipient_email
FROM notifications n
JOIN users u ON u.id = n.user_id
ORDER BY n.created_at DESC
LIMIT 20;

-- SECTION 4: Check trigger function execution count
SELECT 
  funcname,
  calls,
  total_time,
  self_time
FROM pg_stat_user_functions 
WHERE funcname IN ('notify_new_application', 'notify_application_status_change');

-- SECTION 5: Check if realtime is enabled for notifications
SELECT * FROM pg_publication_tables 
WHERE tablename = 'notifications';

-- SECTION 6: Manually test the trigger with the most recent application
DO $$
DECLARE
  recent_app applications%ROWTYPE;
  listing_name TEXT;
  applicant_name TEXT;
  owner_id UUID;
  notification_id UUID;
BEGIN
  -- Get the most recent application
  SELECT * INTO recent_app
  FROM applications
  ORDER BY created_at DESC
  LIMIT 1;
  
  RAISE NOTICE 'Testing with application ID: %', recent_app.id;
  
  -- Get listing and user details
  SELECT l.property_name, l.user_id, u.full_name
  INTO listing_name, owner_id, applicant_name
  FROM listings l
  JOIN users u ON u.id = recent_app.user_id
  WHERE l.id = recent_app.listing_id;
  
  RAISE NOTICE 'Listing: %, Owner: %, Applicant: %', listing_name, owner_id, applicant_name;
  
  -- Try to insert notification
  INSERT INTO notifications (user_id, type, title, message, data, navigation_target)
  VALUES (
    owner_id,
    'application',
    'MANUAL TEST: New Application Received! 📋',
    applicant_name || ' has applied for ' || listing_name,
    jsonb_build_object(
      'application_id', recent_app.id,
      'listing_id', recent_app.listing_id,
      'applicant_name', applicant_name,
      'property_name', listing_name
    ),
    'applications_list'
  )
  RETURNING id INTO notification_id;
  
  RAISE NOTICE 'Notification created with ID: %', notification_id;
  
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'ERROR: %', SQLERRM;
END $$;

-- SECTION 7: Check if the manual test notification was created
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
WHERE n.title LIKE '%MANUAL TEST%'
ORDER BY n.created_at DESC
LIMIT 5;
