-- Test if the trigger fires when we manually insert an application

-- 1. First, get valid IDs to use
SELECT id as listing_id, property_name, user_id as owner_id 
FROM listings 
LIMIT 1;

SELECT id as user_id, full_name 
FROM users 
WHERE id != (SELECT user_id FROM listings LIMIT 1)
LIMIT 1;

-- 2. Now manually insert a test application
-- REPLACE the IDs below with real ones from query #1
-- Make sure the user_id is DIFFERENT from the listing owner_id

INSERT INTO applications (listing_id, user_id, position, status, notes)
VALUES (
  '6e5bf9fb-876b-4ddf-b837-685d6a61e09f',  -- Replace with real listing_id
  '5a80596e-e367-4604-9d80-39b9042dedfe',  -- Replace with real user_id (NOT the owner)
  999,
  'pending',
  'Test application to check trigger'
)
RETURNING id, listing_id, user_id, created_at;

-- 3. Check if notification was created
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
  AND n.created_at > NOW() - INTERVAL '1 minute'
ORDER BY n.created_at DESC;

-- 4. If no notification was created, check for trigger errors
SELECT * FROM pg_stat_user_functions 
WHERE funcname = 'notify_new_application';
