-- Diagnostic: Check Messages Table State
-- Run this to understand the current state of the messages table and its policies

-- 1. Check the messages table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'messages'
ORDER BY ordinal_position;

-- 2. Check current RLS policies on messages table
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'messages'
ORDER BY policyname;

-- 3. Check if RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE tablename = 'messages';

-- 4. Check chat_rooms table to verify structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'chat_rooms'
ORDER BY ordinal_position;

-- 5. Test query: Check if current user can see their chat rooms
SELECT 
    cr.id as chat_room_id,
    cr.application_id,
    cr.owner_id,
    cr.applicant_id,
    auth.uid() as current_user_id,
    CASE 
        WHEN cr.owner_id = auth.uid() THEN 'owner'
        WHEN cr.applicant_id = auth.uid() THEN 'applicant'
        ELSE 'neither'
    END as user_role
FROM chat_rooms cr
WHERE cr.owner_id = auth.uid() OR cr.applicant_id = auth.uid()
LIMIT 5;
