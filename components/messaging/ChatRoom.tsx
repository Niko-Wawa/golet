'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/utils/supabase/client';
import { sendMessage, getMessages, subscribeToMessages } from '@/utils/supabase/chat-utils';
import { setTypingIndicator, subscribeToTypingIndicators, addMessageReaction } from '@/utils/supabase/enhanced-messaging';

interface Message {
  id: string;
  content: string;
  sender_id: string;
  created_at: string;
  sender?: { full_name: string; profile_picture_url?: string };
}

export default function ChatRoom({ chatRoomId, currentUserId }: { chatRoomId: string; currentUserId: string }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [typingUsers, setTypingUsers] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    loadMessages();
    
    const messageSubscription = subscribeToMessages(chatRoomId, (payload) => {
      if (payload.eventType === 'INSERT') {
        setMessages(prev => [...prev, payload.new]);
        scrollToBottom();
      }
    });

    const typingSubscription = subscribeToTypingIndicators(chatRoomId, (payload) => {
      if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
        if (payload.new.user_id !== currentUserId) {
          setTypingUsers(prev => [...new Set([...prev, payload.new.user_id])]);
        }
      } else if (payload.eventType === 'DELETE') {
        setTypingUsers(prev => prev.filter(id => id !== payload.old.user_id));
      }
    });

    return () => {
      messageSubscription.then(sub => sub.unsubscribe());
      typingSubscription.then(sub => sub.unsubscribe());
    };
  }, [chatRoomId]);

  const loadMessages = async () => {
    try {
      const data = await getMessages(chatRoomId);
      setMessages(data);
      scrollToBottom();
    } catch (error) {
      console.error('Error loading messages:', error);
    } finally {
      setLoading(false);
    }
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleTyping = () => {
    setTypingIndicator(chatRoomId, currentUserId, true);
    
    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }
    
    typingTimeoutRef.current = setTimeout(() => {
      setTypingIndicator(chatRoomId, currentUserId, false);
    }, 3000);
  };

  const handleSend = async () => {
    if (!newMessage.trim()) return;

    try {
      await sendMessage(chatRoomId, currentUserId, newMessage);
      setNewMessage('');
      setTypingIndicator(chatRoomId, currentUserId, false);
    } catch (error) {
      console.error('Error sending message:', error);
    }
  };

  const handleReaction = async (messageId: string, emoji: string) => {
    try {
      await addMessageReaction(messageId, currentUserId, emoji);
    } catch (error) {
      console.error('Error adding reaction:', error);
    }
  };

  if (loading) return <div className="p-4">Loading messages...</div>;

  return (
    <div className="flex flex-col h-full">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex ${msg.sender_id === currentUserId ? 'justify-end' : 'justify-start'}`}
          >
            <div
              className={`max-w-[70%] rounded-lg p-3 ${
                msg.sender_id === currentUserId
                  ? 'bg-blue-500 text-white'
                  : 'bg-gray-200 text-gray-900'
              }`}
            >
              <p>{msg.content}</p>
              <div className="flex gap-1 mt-1">
                {['👍', '❤️', '😊'].map(emoji => (
                  <button
                    key={emoji}
                    onClick={() => handleReaction(msg.id, emoji)}
                    className="text-xs hover:scale-125 transition"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>

      {typingUsers.length > 0 && (
        <div className="px-4 py-2 text-sm text-gray-500">
          Someone is typing...
        </div>
      )}

      <div className="border-t p-4">
        <div className="flex gap-2">
          <input
            type="text"
            value={newMessage}
            onChange={(e) => {
              setNewMessage(e.target.value);
              handleTyping();
            }}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="Type a message..."
            className="flex-1 px-4 py-2 border rounded-lg focus:outline-none focus:ring-2"
          />
          <button
            onClick={handleSend}
            className="px-6 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600"
          >
            Send
          </button>
        </div>
      </div>
    </div>
  );
}
