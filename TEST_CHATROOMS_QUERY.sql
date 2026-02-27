-- Test the exact query the app is using

-- 1. Get a user ID to test with
SELECT id, email, full_name FROM users LIMIT 5;

-- 2. Test the chat rooms query for a specific user
-- Replace 'USER_ID_HERE' with an actual user ID from query #1
SELECT 
  cr.*,
  a.id as application_id,
  a.status as application_status,
  l.id as listing_id,
  l.property_name,
  owner.full_name as owner_name,
  applicant.full_name as applicant_name
FROM chat_rooms cr
LEFT JOIN applications a ON a.id = cr.application_id
LEFT JOIN listings l ON l.id = a.listing_id
LEFT JOIN users owner ON owner.id = cr.owner_id
LEFT JOIN users applicant ON applicant.id = cr.applicant_id
WHERE cr.owner_id = '32220e6e-de38-4346-a912-ac5bc3b176e4' 
   OR cr.applicant_id = '32220e6e-de38-4346-a912-ac5bc3b176e4'
ORDER BY cr.updated_at DESC;

-- 3. Check RLS policies are working
-- This simulates what the app sees
SET LOCAL ROLE authenticated;
SET LOCAL request.jwt.claims.sub TO '32220e6e-de38-4346-a912-ac5bc3b176e4';

SELECT 
  cr.id,
  cr.owner_id,
  cr.applicant_id,
  cr.created_at
FROM chat_rooms cr
WHERE cr.owner_id = '32220e6e-de38-4346-a912-ac5bc3b176e4'
   OR cr.applicant_id = '32220e6e-de38-4346-a912-ac5bc3b176e4';

RESET ROLE;
