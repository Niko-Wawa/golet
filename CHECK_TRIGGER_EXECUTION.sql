-- Check if the trigger function has been executed

-- 1. Check function execution statistics
SELECT 
  funcname,
  calls,
  total_time,
  self_time
FROM pg_stat_user_functions 
WHERE funcname = 'notify_new_application';

-- 2. Let's manually test the trigger by inserting an application
-- First get valid IDs
SELECT 
  l.id as listing_id, 
  l.property_name,
  l.user_id as owner_id
FROM listings l
LIMIT 1;

-- Get a different user (tenant)
SELECT 
  u.id as tenant_id,
  u.full_name
FROM users u
WHERE u.id != (SELECT user_id FROM listings LIMIT 1)
LIMIT 1;

-- 3. Now insert a test application with the IDs from above
-- IMPORTANT: Replace these IDs with real ones from the queries above
INSERT INTO applications (listing_id, user_id, position, status, notes)
VALUES (
  '6e5bf9fb-876b-4ddf-b837-685d6a61e09f',  -- listing_id from query above
  '5a80596e-e367-4604-9d80-39b9042dedfe',  -- tenant_id from query above (NOT the owner)
  1000,
  'pending',
  'Manual test to check trigger'
)
RETURNING *;

-- 4. Immediately check if notification was created
SELECT 
  n.*,
  u.full_name as recipient_name
FROM notifications n
JOIN users u ON u.id = n.user_id
WHERE n.created_at > NOW() - INTERVAL '1 minute'
ORDER BY n.created_at DESC;

-- 5. Check function stats again to see if calls increased
SELECT 
  funcname,
  calls,
  total_time,
  self_time
FROM pg_stat_user_functions 
WHERE funcname = 'notify_new_application';
