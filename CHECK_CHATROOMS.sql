-- Check if chat rooms are being created

-- 1. Recent applications
SELECT 
  a.id as application_id,
  a.listing_id,
  a.user_id as tenant_id,
  a.created_at,
  l.user_id as landlord_id
FROM applications a
JOIN listings l ON l.id = a.listing_id
ORDER BY a.created_at DESC
LIMIT 5;

-- 2. Chat rooms for these applications
SELECT 
  cr.id as chat_room_id,
  cr.application_id,
  cr.owner_id,
  cr.applicant_id,
  cr.created_at
FROM chat_rooms cr
ORDER BY cr.created_at DESC
LIMIT 5;

-- 3. Check if chat rooms exist for recent applications
SELECT 
  a.id as application_id,
  a.created_at as app_created,
  cr.id as chat_room_id,
  cr.created_at as chat_created,
  CASE 
    WHEN cr.id IS NULL THEN 'NO CHAT ROOM'
    ELSE 'HAS CHAT ROOM'
  END as status
FROM applications a
LEFT JOIN chat_rooms cr ON cr.application_id = a.id
ORDER BY a.created_at DESC
LIMIT 10;
