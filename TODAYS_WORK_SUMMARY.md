# Work Summary: Chat System and Notifications Fixes

## Overview
Fixed critical issues with the chat/messaging system and continued debugging notification and conversation functionality.

## Issues Identified and Fixed

### 1. Messages Table Schema Mismatch
**Problem**: The messages table had conflicting schemas and missing columns
- Code was trying to insert `read: false` but column didn't exist
- Code was trying to join with `profiles` table but foreign key relationship didn't exist
- Error: `PGRST204 - Could not find the 'read' column of 'messages' in the schema cache`

**Solution**: 
- Simplified message insert to only use 3 core columns: `chat_room_id`, `sender_id`, `content`
- Removed profiles join from message queries
- Updated real-time subscription to use payload directly

### 2. RLS Policy Issues
**Problem**: Old RLS policies were checking for `application_id` in messages table, but current schema uses `chat_room_id`

**Solution**: 
- Created `FIX_MESSAGES_RLS_POLICY.sql` to update policies
- Verified correct policies exist:
  - "Users can view messages in their chat rooms" - checks chat_room_id
  - "Users can insert messages in their chat rooms" - checks chat_room_id

### 3. Chat Page Functionality
**Problem**: Chat page had multiple iterations with bugs and schema mismatches

**Solution**:
- Created clean, minimal chat page at `app/chat/page.tsx`
- Removed all non-existent column references
- Simplified to core functionality: load messages, send messages, real-time updates
- Uses query parameter routing: `/chat?id={chatRoomId}`

### 4. Conversations List
**Problem**: Conversations weren't showing up initially

**Solution**:
- `app/chats/page.tsx` successfully loads and displays conversations
- Shows chat rooms for both "My Applications" (as tenant) and "My Listings" (as landlord)
- Displays 3 conversations on each emulator
- Includes debug logging for troubleshooting

## Files Created/Modified

### New Files
- `FIX_MESSAGES_RLS_POLICY.sql` - SQL to fix RLS policies for messages table
- `CHECK_MESSAGES_TABLE_STATE.sql` - Diagnostic SQL to check messages table structure
- `CHECK_MESSAGES_COLUMNS.sql` - SQL to verify column existence

### Modified Files
- `app/chat/page.tsx` - Simplified chat interface with only existing columns
- `app/chats/page.tsx` - Working conversations list (already existed, verified working)

## Current State

### Working
- `/chats` page displays all conversations correctly
- Chat rooms are created for applications
- Users can navigate to individual chat rooms
- Real-time subscription is configured

### Not Working Yet
- Message sending fails due to schema cache issues
- Need to either:
  1. Add missing columns to database (`read`, foreign key to profiles), OR
  2. Keep simplified version with just 3 columns (current approach)

## Technical Details

### Messages Table Structure (Actual)
Based on database query, the messages table has these columns:
- `id` (uuid)
- `chat_room_id` (uuid)
- `sender_id` (uuid)
- `content` (text)
- `created_at` (timestamp)
- `updated_at` (timestamp)
- Plus many other columns from a different system (topic, extension, payload, etc.)

### Chat Room Flow
1. Tenant applies to property → Application created
2. Trigger creates chat_room with `application_id`, `owner_id`, `applicant_id`
3. Both users can see conversation in `/chats`
4. Click conversation → Navigate to `/chat?id={chatRoomId}`
5. Messages load and real-time subscription starts
6. Send message → Insert into messages table → Real-time update to both users

### RLS Policies (Correct)
```sql
-- View messages
EXISTS (
  SELECT 1 FROM chat_rooms
  WHERE chat_rooms.id = messages.chat_room_id
  AND (chat_rooms.owner_id = auth.uid() OR chat_rooms.applicant_id = auth.uid())
)

-- Insert messages
sender_id = auth.uid() AND
EXISTS (
  SELECT 1 FROM chat_rooms
  WHERE chat_rooms.id = messages.chat_room_id
  AND (chat_rooms.owner_id = auth.uid() OR chat_rooms.applicant_id = auth.uid())
)
```

## Next Steps (When Ready to Continue)

1. Run diagnostic SQL to get exact column list:
```sql
SELECT column_name, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public' AND table_name = 'messages'
ORDER BY ordinal_position;
```

2. Either:
   - Option A: Add missing columns and relationships to match code expectations
   - Option B: Keep simplified version (current approach - should work)

3. Test message sending between two emulators

4. Add user names back to messages (requires fixing profiles relationship)

## Build Commands Used
```bash
pnpm build
npx cap sync android
cd android && ./gradlew assembleDebug
adb -s emulator-5554 install -r app/build/outputs/apk/debug/app-debug.apk && adb -s emulator-5556 install -r app/build/outputs/apk/debug/app-debug.apk
```

## Notes
- Two Android emulators in use: `emulator-5554` and `emulator-5556`
- App uses static export (`output: export`) for Capacitor compatibility
- All API routes replaced with direct Supabase queries
- Chat system uses query parameters instead of dynamic routes
