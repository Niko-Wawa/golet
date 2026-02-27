-- ============================================
-- TEST: Check if trigger fires on INSERT
-- ============================================

-- First, let's see what user IDs we have
SELECT id, full_name, email FROM users LIMIT 5;

-- Check existing applications
SELECT id, listing_id, user_id, status FROM applications ORDER BY created_at DESC LIMIT 3;

-- Check existing listings
SELECT id, property_name, user_id as owner_id FROM listings LIMIT 5;

-- Now let's manually insert a test application to see if trigger fires
-- IMPORTANT: Replace these IDs with real ones from the queries above
-- Use a listing_id and user_id that exist in your database

-- Example (REPLACE WITH YOUR REAL IDs):
-- INSERT INTO applications (listing_id, user_id, position, status)
-- VALUES (
--   'your-listing-id-here',
--   'your-user-id-here',
--   999,
--   'pending'
-- );

-- After running the insert above, check if notification was created:
-- SELECT * FROM notifications WHERE type = 'application' ORDER BY created_at DESC LIMIT 5;

-- ============================================
-- ALTERNATIVE: Check trigger execution logs
-- ============================================

-- Check if there are any errors in the trigger
SELECT * FROM pg_stat_user_functions 
WHERE funcname = 'notify_new_application';

-- Check for any trigger-related errors
SELECT * FROM pg_stat_database WHERE datname = current_database();
