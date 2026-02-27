# Chat System Refactoring Status

## Goal
Remove all API route dependencies from chat components for Capacitor static export compatibility.

## ✅ Completed

### 1. Created Chat Utilities (`utils/supabase/chat-utils.ts`)
Comprehensive utility functions that replace API routes:
- `getChatRoomByApplication()` - Get or create chat room
- `getChatRoomById()` - Get chat room with details
- `getMessages()` - Load messages for a room
- `sendMessage()` - Send a new message
- `markMessagesAsRead()` - Mark messages as read
- `getUnreadCount()` - Get unread message count
- `subscribeToMessages()` - Real-time message subscription
- `getUserChatRooms()` - Get all chat rooms for a user

### 2. Refactored Components
- ✅ `components/ChatRoom.tsx` - Now uses chat-utils instead of API routes
- ✅ `app/chats/page.tsx` - Already using direct Supabase queries (no changes needed)

## ⏳ Still Need to Refactor

### 3. Remaining Components
- ❌ `components/ChatTabs.tsx` - Still calling `/api/chat/rooms/`
- ❌ `components/MobileChatInterface.tsx` - Still calling `/api/chat/rooms/`
- ❌ `components/ChatPageClient.tsx` (if exists) - May need updates

## Next Steps

1. **Update ChatTabs.tsx**
   - Replace `fetch('/api/chat/rooms/${app.id}')` with `getChatRoomByApplication(app.id)`
   - Replace message fetching with `getMessages()`
   - Replace message sending with `sendMessage()`

2. **Update MobileChatInterface.tsx**
   - Same changes as ChatTabs.tsx

3. **Test the complete flow:**
   - Click chat icon → Navigate to `/chats`
   - See list of conversations
   - Click a conversation → Open chat
   - Send messages → Real-time updates work
   - Both users can see and send messages

## Build and Deploy

After all components are refactored:

```bash
cd ~/golet
pnpm build
npx cap sync android
cd android && ./gradlew assembleDebug
adb -s emulator-5554 install -r app/build/outputs/apk/debug/app-debug.apk && adb -s emulator-5556 install -r app/build/outputs/apk/debug/app-debug.apk
```

## Current Status

- Chat utilities: ✅ Complete
- ChatRoom component: ✅ Refactored
- ChatTabs component: ⏳ In progress
- MobileChatInterface: ⏳ Pending
- Testing: ⏳ Pending

Once all components are refactored, the entire chat system will work without API routes in Capacitor!
