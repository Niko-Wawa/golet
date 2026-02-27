-- Fix Messages RLS Policy for Chat System
-- This fixes the issue where messages cannot be inserted because the RLS policy
-- is checking for application_id instead of chat_room_id

-- First, drop any old/conflicting policies on messages table
DROP POLICY IF EXISTS "Users can send messages in their applications" ON messages;
DROP POLICY IF EXISTS "Users can view messages in their applications" ON messages;
DROP POLICY IF EXISTS "Users can insert messages in their chat rooms" ON messages;
DROP POLICY IF EXISTS "Users can view messages in their chat rooms" ON messages;

-- Recreate the correct policies for the chat_room_id based schema
CREATE POLICY "Users can view messages in their chat rooms" ON messages
    FOR SELECT USING (
        EXISTS (
            SELECT 1 FROM chat_rooms
            WHERE chat_rooms.id = messages.chat_room_id
            AND (chat_rooms.owner_id = auth.uid() OR chat_rooms.applicant_id = auth.uid())
        )
    );

CREATE POLICY "Users can insert messages in their chat rooms" ON messages
    FOR INSERT WITH CHECK (
        sender_id = auth.uid() AND
        EXISTS (
            SELECT 1 FROM chat_rooms
            WHERE chat_rooms.id = messages.chat_room_id
            AND (chat_rooms.owner_id = auth.uid() OR chat_rooms.applicant_id = auth.uid())
        )
    );

-- Verify the policies were created
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual, with_check
FROM pg_policies
WHERE tablename = 'messages'
ORDER BY policyname;
