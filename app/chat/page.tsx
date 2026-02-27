/**
 * CHAT PAGE - Individual Chat Room Interface
 * 
 * PURPOSE: Displays a one-on-one chat interface between landlord and tenant
 * for a specific property application. Supports real-time messaging.
 * 
 * PERSONAL: I developed this chat interface to enable communication between
 * landlords and tenants within the application process.
 * 
 * AI SOURCE: ChatGPT assisted with Supabase real-time subscription setup
 * NOTES: I fully understood and adapted the real-time messaging pattern to
 * work with my chat_rooms and messages table structure.
 * 
 * EXTERNAL: Supabase Realtime documentation for subscription patterns
 * ADAPTATION: Simplified to use only existing database columns (chat_room_id,
 * sender_id, content) after discovering schema cache issues with additional
 * columns like 'read' and foreign key relationships.
 */

'use client'

// ORGANISATIONAL: Next.js and React imports from framework
import { useEffect, useState, Suspense } from 'react'
import { useSearchParams, useRouter } from 'next/navigation'

// PERSONAL: My Supabase client and auth setup
import { createClient } from '@/utils/supabase/client'
import { useAuth } from '@/components/providers/AuthProvider'

// ORGANISATIONAL: UI components from shadcn/ui library
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { ArrowLeft, Send } from 'lucide-react'
import { Card } from '@/components/ui/card'

/**
 * Message interface
 * PERSONAL: Defined based on my messages table structure
 * NOTES: Simplified to only include columns that exist in database
 */
interface Message {
  id: string
  content: string
  sender_id: string
  created_at: string
}

/**
 * ChatPageContent Component
 * PERSONAL: Main chat interface component I developed
 * 
 * FEATURES:
 * - Loads chat room details and message history
 * - Real-time message updates via Supabase subscriptions
 * - Send new messages
 * - Visual distinction between sent and received messages
 */
function ChatPageContent() {
  // ORGANISATIONAL: Next.js routing hooks
  const searchParams = useSearchParams()
  const router = useRouter()
  
  // PERSONAL: My auth context for current user
  const { user } = useAuth()
  
  // PERSONAL: Get chat room ID from URL query parameter
  // NOTES: Using query params instead of dynamic routes for Capacitor static export compatibility
  const chatRoomId = searchParams.get('id')

  // PERSONAL: State management for chat functionality
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [chatRoom, setChatRoom] = useState<any>(null)
  const [sending, setSending] = useState(false)

  /**
   * Load chat on mount
   * PERSONAL: Effect to initialize chat when component loads
   */
  useEffect(() => {
    if (!user || !chatRoomId) {
      router.push('/chats')
      return
    }
    loadChat()
  }, [user, chatRoomId])

  /**
   * loadChat function
   * PERSONAL: I developed this to load chat room details, message history,
   * and set up real-time subscriptions
   * 
   * AI SOURCE: ChatGPT helped with Supabase real-time subscription pattern
   * ADAPTATION: I adapted it to work with my specific table structure and
   * removed profile joins due to missing foreign key relationships
   */
  const loadChat = async () => {
    if (!user || !chatRoomId) return

    const supabase = createClient()

    // PERSONAL: Load chat room details to verify access
    const { data: room } = await supabase
      .from('chat_rooms')
      .select('*')
      .eq('id', chatRoomId)
      .single()

    setChatRoom(room)

    // PERSONAL: Load message history
    // NOTES: Only selecting columns that exist in database to avoid schema cache errors
    // Previously tried to join with profiles table but foreign key didn't exist
    const { data: msgs } = await supabase
      .from('messages')
      .select('id, content, sender_id, created_at')
      .eq('chat_room_id', chatRoomId)
      .order('created_at', { ascending: true })

    setMessages(msgs || [])
    setLoading(false)

    // EXTERNAL: Supabase Realtime documentation - subscription pattern
    // PERSONAL: I configured this to listen for new messages in this chat room
    // NOTES: Real-time updates allow both users to see messages instantly
    const channel = supabase
      .channel(`chat-${chatRoomId}`)
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `chat_room_id=eq.${chatRoomId}`
      }, (payload) => {
        const newMsg = payload.new as Message
        setMessages(prev => [...prev, newMsg])
      })
      .subscribe()

    // PERSONAL: Cleanup function to unsubscribe when component unmounts
    return () => {
      supabase.removeChannel(channel)
    }
  }

  /**
   * handleSend function
   * PERSONAL: I developed this to send new messages to the database
   * 
   * NOTES: Simplified to only insert 3 required columns after discovering
   * that 'read' column and other fields don't exist in the messages table.
   * This was causing PGRST204 schema cache errors.
   * 
   * ADAPTATION: Removed 'read: false' and other non-existent columns that
   * were causing insert failures
   */
  const handleSend = async () => {
    if (!newMessage.trim() || !user || !chatRoomId || sending) return

    setSending(true)
    const supabase = createClient()

    // PERSONAL: Insert message with only the 3 core columns that exist
    // NOTES: chat_room_id, sender_id, content are the only required fields
    const { error: insertError } = await supabase
      .from('messages')
      .insert({
        chat_room_id: chatRoomId,
        sender_id: user.id,
        content: newMessage.trim()
      })

    if (insertError) {
      alert(`Failed to send: ${insertError.message}`)
      setSending(false)
      return
    }

    setNewMessage('')
    setSending(false)
  }

  // PERSONAL: Loading state UI
  if (loading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>
  }

  /**
   * Chat UI Layout
   * PERSONAL: I designed this layout with three sections:
   * 1. Header with back button
   * 2. Message list (scrollable)
   * 3. Input area for new messages
   * 
   * NOTES: Messages are color-coded - blue for sent, gray for received
   */
  return (
    <div className="flex flex-col h-screen">
      {/* PERSONAL: Header with navigation */}
      <div className="p-4 border-b bg-white">
        <Button variant="ghost" onClick={() => router.push('/chats')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Chats
        </Button>
      </div>

      {/* PERSONAL: Message list area */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.length === 0 ? (
          <div className="text-center text-gray-500 mt-8">
            No messages yet. Start the conversation!
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.sender_id === user?.id ? 'justify-end' : 'justify-start'}`}
            >
              <Card className={`max-w-[70%] p-3 ${
                msg.sender_id === user?.id ? 'bg-blue-500 text-white' : 'bg-gray-100'
              }`}>
                <p>{msg.content}</p>
              </Card>
            </div>
          ))
        )}
      </div>

      {/* PERSONAL: Message input area */}
      <div className="p-4 border-t bg-white">
        <div className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && !sending && handleSend()}
            placeholder="Type a message..."
            disabled={sending}
          />
          <Button onClick={handleSend} disabled={!newMessage.trim() || sending}>
            {sending ? '...' : <Send className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </div>
  )
}

/**
 * ChatPage Component (Default Export)
 * ORGANISATIONAL: Next.js Suspense wrapper pattern for useSearchParams
 * NOTES: Required to prevent hydration errors when using query parameters
 */
export default function ChatPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ChatPageContent />
    </Suspense>
  )
}
