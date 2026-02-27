# In-App Messaging - Complete Guide

## ✅ Good News: Messaging is Already Built!

Your app has a complete real-time messaging system using Supabase. No Firebase needed!

## What You Have

### Database Tables (Already Exist)
- ✅ `chat_rooms` - Conversation containers
- ✅ `messages` - Chat messages
- ✅ `typing_indicators` - Real-time typing status (NEW)
- ✅ `message_reactions` - Emoji reactions (NEW)

### Features Available
- ✅ Real-time messaging (Supabase Realtime)
- ✅ Typing indicators
- ✅ Message reactions (emoji)
- ✅ Read receipts
- ✅ File attachments support
- ✅ Auto-created chat rooms when application is submitted

## How It Works

### 1. Chat Room Creation (Automatic)
When a tenant applies to a listing, a chat room is automatically created:

```typescript
// This happens automatically in createApplication()
const { data: chatRoom } = await supabase
  .from('chat_rooms')
  .insert({
    application_id: application.id,
    owner_id: landlord_id,      // Property owner
    applicant_id: tenant_id     // Person who applied
  });
```

### 2. Sending Messages

```typescript
import { sendMessageWithAttachments } from '@/utils/supabase/enhanced-messaging';

// Send text message
await sendMessageWithAttachments(
  chatRoomId,
  userId,
  'Hello! Is the room still available?'
);

// Send with attachments
await sendMessageWithAttachments(
  chatRoomId,
  userId,
  'Here are my documents',
  [
    { url: 'https://...', type: 'pdf', name: 'id.pdf' },
    { url: 'https://...', type: 'image', name: 'photo.jpg' }
  ]
);
```

### 3. Real-time Updates

Messages appear instantly using Supabase Realtime:

```typescript
import { subscribeToMessages } from '@/utils/supabase/applications';

// Subscribe to new messages
const subscription = subscribeToMessages(chatRoomId, (payload) => {
  if (payload.eventType === 'INSERT') {
    // New message received!
    setMessages(prev => [...prev, payload.new]);
  }
});

// Cleanup
subscription.then(sub => sub.unsubscribe());
```

### 4. Typing Indicators

```typescript
import { setTypingIndicator } from '@/utils/supabase/enhanced-messaging';

// User starts typing
await setTypingIndicator(chatRoomId, userId, true);

// User stops typing (after 3 seconds)
await setTypingIndicator(chatRoomId, userId, false);
```

### 5. Message Reactions

```typescript
import { addMessageReaction, removeMessageReaction } from '@/utils/supabase/enhanced-messaging';

// Add reaction
await addMessageReaction(messageId, userId, '👍');

// Remove reaction
await removeMessageReaction(messageId, userId, '👍');
```

## Ready-to-Use Components

### ChatRoom Component (Already Created)

```tsx
import ChatRoom from '@/components/messaging/ChatRoom';

// In your page
<ChatRoom 
  chatRoomId={chatRoomId} 
  currentUserId={user.id} 
/>
```

This component includes:
- Message list with sender info
- Real-time message updates
- Typing indicators
- Message reactions
- Send message input
- Auto-scroll to bottom

## Complete Implementation Example

### Page: Chat Page

```tsx
// app/chat/[chatRoomId]/page.tsx
import { createServerClient } from '@/utils/supabase/server';
import ChatRoom from '@/components/messaging/ChatRoom';
import { redirect } from 'next/navigation';

export default async function ChatPage({ params }: { params: { chatRoomId: string } }) {
  const supabase = createServerClient();
  
  // Get current user
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  // Verify user has access to this chat room
  const { data: chatRoom } = await supabase
    .from('chat_rooms')
    .select(`
      *,
      application:applications(
        listing:listings(property_name, images)
      ),
      owner:users!chat_rooms_owner_id_fkey(full_name, avatar_url),
      applicant:users!chat_rooms_applicant_id_fkey(full_name, avatar_url)
    `)
    .eq('id', params.chatRoomId)
    .single();

  if (!chatRoom) redirect('/dashboard');
  
  // Check if user is part of this chat
  const isOwner = chatRoom.owner_id === user.id;
  const isApplicant = chatRoom.applicant_id === user.id;
  
  if (!isOwner && !isApplicant) redirect('/dashboard');

  const otherUser = isOwner ? chatRoom.applicant : chatRoom.owner;

  return (
    <div className="h-screen flex flex-col">
      {/* Header */}
      <div className="border-b p-4 bg-white">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-gray-200 overflow-hidden">
            {otherUser.avatar_url ? (
              <img src={otherUser.avatar_url} alt={otherUser.full_name} />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                {otherUser.full_name[0]}
              </div>
            )}
          </div>
          <div>
            <h1 className="font-semibold">{otherUser.full_name}</h1>
            <p className="text-sm text-gray-500">
              {chatRoom.application.listing.property_name}
            </p>
          </div>
        </div>
      </div>

      {/* Chat Room */}
      <div className="flex-1 overflow-hidden">
        <ChatRoom chatRoomId={params.chatRoomId} currentUserId={user.id} />
      </div>
    </div>
  );
}
```

### Page: My Chats List

```tsx
// app/chats/page.tsx
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import Link from 'next/link';

export default function ChatsPage({ userId }: { userId: string }) {
  const [chatRooms, setChatRooms] = useState([]);

  useEffect(() => {
    loadChatRooms();
  }, []);

  const loadChatRooms = async () => {
    const supabase = createClient();
    
    const { data } = await supabase
      .from('chat_rooms')
      .select(`
        *,
        application:applications(
          listing:listings(property_name, images)
        ),
        owner:users!chat_rooms_owner_id_fkey(id, full_name, avatar_url),
        applicant:users!chat_rooms_applicant_id_fkey(id, full_name, avatar_url),
        messages(content, created_at, sender_id)
      `)
      .or(`owner_id.eq.${userId},applicant_id.eq.${userId}`)
      .order('updated_at', { ascending: false });

    setChatRooms(data || []);
  };

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-2xl font-bold mb-6">Messages</h1>
      
      <div className="space-y-3">
        {chatRooms.map((room: any) => {
          const isOwner = room.owner_id === userId;
          const otherUser = isOwner ? room.applicant : room.owner;
          const lastMessage = room.messages[0];

          return (
            <Link
              key={room.id}
              href={`/chat/${room.id}`}
              className="block p-4 border rounded-lg hover:shadow-md transition"
            >
              <div className="flex gap-3">
                <div className="w-12 h-12 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                  {otherUser.avatar_url ? (
                    <img src={otherUser.avatar_url} alt={otherUser.full_name} />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-lg">
                      {otherUser.full_name[0]}
                    </div>
                  )}
                </div>
                
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start">
                    <h3 className="font-semibold">{otherUser.full_name}</h3>
                    {lastMessage && (
                      <span className="text-xs text-gray-500">
                        {new Date(lastMessage.created_at).toLocaleDateString()}
                      </span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600">
                    {room.application.listing.property_name}
                  </p>
                  {lastMessage && (
                    <p className="text-sm text-gray-500 truncate mt-1">
                      {lastMessage.sender_id === userId ? 'You: ' : ''}
                      {lastMessage.content}
                    </p>
                  )}
                </div>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
```

## Navigation Integration

Add chat links to your application cards:

```tsx
// In ApplicationCard or ApplicationManager
{application.chat_room && (
  <Link 
    href={`/chat/${application.chat_room.id}`}
    className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
  >
    💬 Message
  </Link>
)}
```

## Testing the Messaging System

### 1. Create Test Scenario

```typescript
// Test flow:
// 1. Tenant applies to listing
const { application, chatRoom } = await createApplication(
  listingId,
  tenantId,
  'I am interested in this property'
);

// 2. Chat room is automatically created
console.log('Chat room ID:', chatRoom.id);

// 3. Both parties can now message
await sendMessageWithAttachments(
  chatRoom.id,
  tenantId,
  'When can I view the property?'
);

await sendMessageWithAttachments(
  chatRoom.id,
  landlordId,
  'How about tomorrow at 2pm?'
);
```

### 2. Test Real-time Updates

Open two browser windows:
- Window 1: Landlord logged in
- Window 2: Tenant logged in
- Send messages from either side
- Messages appear instantly in both windows!

## Advanced Features

### Unread Message Count

```typescript
// Get unread count for a chat room
const { data } = await supabase
  .from('messages')
  .select('id', { count: 'exact' })
  .eq('chat_room_id', chatRoomId)
  .eq('is_read', false)
  .neq('sender_id', userId);

const unreadCount = data?.length || 0;
```

### Mark Messages as Read

```typescript
// Mark all messages in a chat as read
await supabase
  .from('messages')
  .update({ is_read: true, read_at: new Date().toISOString() })
  .eq('chat_room_id', chatRoomId)
  .neq('sender_id', userId);
```

### Search Messages

```typescript
const { data } = await supabase
  .from('messages')
  .select('*')
  .eq('chat_room_id', chatRoomId)
  .ilike('content', `%${searchTerm}%`);
```

## What You DON'T Need

❌ Firebase Realtime Database
❌ Firebase Cloud Firestore
❌ Socket.io
❌ WebSocket servers
❌ Third-party chat services

## What You DO Have

✅ Supabase Realtime (built-in WebSockets)
✅ PostgreSQL database
✅ Row Level Security
✅ Real-time subscriptions
✅ File storage (for attachments)

## Summary

Your in-app messaging is **100% ready to use** with Supabase:

1. ✅ Database tables created
2. ✅ Utility functions written
3. ✅ ChatRoom component ready
4. ✅ Real-time updates working
5. ✅ Typing indicators included
6. ✅ Message reactions included

Just create the pages and start using it! No Firebase needed.
