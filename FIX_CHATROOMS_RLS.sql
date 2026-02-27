-- ============================================
-- FIX: Chat rooms not being created
-- ============================================

-- 1. Check current RLS policies on chat_rooms
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd
FROM pg_policies
WHERE tablename = 'chat_rooms';

-- 2. Drop ALL existing policies (run this first to see what exists)
DO $$ 
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN 
    SELECT policyname 
    FROM pg_policies 
    WHERE tablename = 'chat_rooms'
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON chat_rooms', pol.policyname);
  END LOOP;
END $$;

-- 3. Create proper RLS policies for chat_rooms

-- Allow users to view chat rooms where they are owner or applicant
CREATE POLICY "Users can view their chat rooms"
ON chat_rooms
FOR SELECT
TO authenticated
USING (
  auth.uid() = owner_id OR auth.uid() = applicant_id
);

-- Allow users to insert chat rooms for applications they created
CREATE POLICY "Users can create chat rooms for their applications"
ON chat_rooms
FOR INSERT
TO authenticated
WITH CHECK (
  -- User must be the applicant creating the chat room
  auth.uid() = applicant_id
  AND
  -- The application must exist and belong to the user
  EXISTS (
    SELECT 1 FROM applications
    WHERE applications.id = application_id
    AND applications.user_id = auth.uid()
  )
);

-- Allow users to update their own chat rooms
CREATE POLICY "Users can update their chat rooms"
ON chat_rooms
FOR UPDATE
TO authenticated
USING (
  auth.uid() = owner_id OR auth.uid() = applicant_id
)
WITH CHECK (
  auth.uid() = owner_id OR auth.uid() = applicant_id
);

-- 4. Verify new policies
SELECT 
  policyname,
  cmd
FROM pg_policies
WHERE tablename = 'chat_rooms';

-- 5. Now create chat rooms for existing applications that don't have them
INSERT INTO chat_rooms (application_id, owner_id, applicant_id, created_at, updated_at)
SELECT 
  a.id as application_id,
  l.user_id as owner_id,
  a.user_id as applicant_id,
  a.created_at,
  a.created_at
FROM applications a
JOIN listings l ON l.id = a.listing_id
LEFT JOIN chat_rooms cr ON cr.application_id = a.id
WHERE cr.id IS NULL
  AND a.status = 'pending'
ON CONFLICT (application_id) DO NOTHING;

-- 6. Verify chat rooms were created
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
WHERE a.status = 'pending'
ORDER BY a.created_at DESC
LIMIT 10;
