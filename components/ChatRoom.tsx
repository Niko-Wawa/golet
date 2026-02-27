"use client"

import { useState, useEffect, useRef, useMemo } from "react"
import { createClient } from "@/utils/supabase/client"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useToast } from "@/hooks/use-toast"
import { 
  ArrowLeft, 
  Send, 
  MessageSquare, 
  Loader2, 
  AlertCircle 
} from "lucide-react"
import { 
  getChatRoomByApplication,
  getMessages,
  sendMessage as sendMessageUtil,
  subscribeToMessages
} from "@/utils/supabase/chat-utils"

type Message = {
  id: string
  content: string
  sender_id: string
  created_at: string
  sender?: {
    id: string
    full_name?: string
    avatar_url?: string
  }
}

function MessageBubble({ message }: { message: Message }) {
  const supabase = useMemo(() => createClient(), [])
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null)
    })
  }, [supabase])

  const isOwnMessage = message.sender_id === currentUserId
  const senderName = message.sender?.full_name || 'Unknown'
  const initials = senderName.split(' ').map(n => n[0]).join('').toUpperCase()

  return (
    <div className={`flex gap-3 ${isOwnMessage ? 'flex-row-reverse' : ''}`}>
      <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center flex-shrink-0">
        {message.sender?.avatar_url ? (
          <img 
            src={message.sender.avatar_url} 
            alt={senderName}
            className="w-full h-full rounded-full object-cover"
          />
        ) : (
          <span className="text-xs font-medium">{initials}</span>
        )}
      </div>
      <div className={`flex flex-col ${isOwnMessage ? 'items-end' : 'items-start'} max-w-[70%]`}>
        <div className={`rounded-lg px-4 py-2 ${
          isOwnMessage 
            ? 'bg-blue-600 text-white' 
            : 'bg-gray-100 text-gray-900'
        }`}>
          <p className="text-sm whitespace-pre-wrap break-words">{message.content}</p>
        </div>
        <span className="text-xs text-gray-500 mt-1">
          {new Date(message.created_at).toLocaleTimeString([], { 
            hour: '2-digit', 
            minute: '2-digit' 
          })}
        </span>
      </div>
    </div>
  )
}

interface ChatRoomProps {
  applicationId: string
  listingName: string
  applicantName: string
  onClose: () => void
}

export default function ChatRoom({ applicationId, listingName, applicantName, onClose }: ChatRoomProps) {
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [chatRoomId, setChatRoomId] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [currentUserId, setCurrentUserId] = useState<string | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  
  const supabase = useMemo(() => createClient(), [])
  const realtimeChannelRef = useRef<any>(null)
  const { toast } = useToast()

  // Get current user
  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => {
      setCurrentUserId(data.user?.id || null)
    })
  }, [supabase])

  // Scroll to bottom when new messages arrive
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  // Initialize chat room and load messages
  useEffect(() => {
    initializeChat()
    
    return () => {
      if (realtimeChannelRef.current) {
        supabase.removeChannel(realtimeChannelRef.current)
      }
    }
  }, [applicationId])

  const initializeChat = async () => {
    try {
      setLoading(true)
      setError(null)

      // Get or create chat room
      const { chatRoom, error: roomError } = await getChatRoomByApplication(applicationId)
      
      if (roomError || !chatRoom) {
        throw new Error('Failed to initialize chat room')
      }

      setChatRoomId(chatRoom.id)

      // Load messages
      const { messages: loadedMessages, error: messagesError } = await getMessages(chatRoom.id)
      
      if (messagesError) {
        throw messagesError
      }

      setMessages(loadedMessages)

      // Set up realtime subscription
      const channel = subscribeToMessages(chatRoom.id, (newMsg) => {
        setMessages(prev => {
          const exists = prev.some(m => m.id === newMsg.id)
          if (exists) return prev
          return [...prev, newMsg]
        })
        scrollToBottom()
      })

      realtimeChannelRef.current = channel

    } catch (error) {
      console.error('Error initializing chat:', error)
      setError('Failed to load chat. Please try again.')
      toast({
        title: "Error",
        description: "Failed to load chat messages.",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSendMessage = async () => {
    if (!newMessage.trim() || !chatRoomId || !currentUserId || sending) return

    try {
      setSending(true)
      
      const { message, error } = await sendMessageUtil(
        chatRoomId,
        currentUserId,
        newMessage.trim()
      )

      if (error || !message) {
        throw new Error('Failed to send message')
      }

      // Message will be added via realtime subscription
      setNewMessage("")

    } catch (error) {
      console.error('Error sending message:', error)
      toast({
        title: "Error",
        description: "Failed to send message. Please try again.",
        variant: "destructive",
      })
    } finally {
      setSending(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault()
      handleSendMessage()
    }
  }

  if (loading) {
    return (
      <Card className="w-full max-w-4xl mx-auto h-[600px]">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle>Chat</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-96">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin text-blue-600 mx-auto mb-4" />
            <p className="text-gray-600">Loading chat...</p>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (error) {
    return (
      <Card className="w-full max-w-4xl mx-auto h-[600px]">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <CardTitle>Chat</CardTitle>
          </div>
        </CardHeader>
        <CardContent className="flex items-center justify-center h-96">
          <div className="text-center">
            <AlertCircle className="h-8 w-8 text-red-600 mx-auto mb-4" />
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={initializeChat} variant="outline">
              Try Again
            </Button>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <Card className="w-full max-w-4xl mx-auto h-[600px] flex flex-col">
      {/* Header */}
      <CardHeader className="border-b">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="sm" onClick={onClose}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <CardTitle className="text-lg">{listingName}</CardTitle>
              <p className="text-sm text-gray-600">Chat with {applicantName}</p>
            </div>
          </div>
          <Badge variant="outline" className="flex items-center gap-1">
            <MessageSquare className="h-3 w-3" />
            {messages.length} messages
          </Badge>
        </div>
      </CardHeader>

      {/* Messages */}
      <CardContent className="flex-1 p-0 min-h-0 flex flex-col">
        <ScrollArea className="flex-1 p-4">
          <div className="space-y-4 pr-2">
            {messages.length === 0 ? (
              <div className="text-center py-8">
                <MessageSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No messages yet</p>
                <p className="text-sm text-gray-500">Start the conversation!</p>
              </div>
            ) : (
              messages.map((message) => (
                <MessageBubble key={message.id} message={message} />
              ))
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>
      </CardContent>

      {/* Message Input */}
      <div className="border-t p-4">
        <div className="flex gap-2">
          <Input
            value={newMessage}
            onChange={(e) => setNewMessage(e.target.value)}
            onKeyPress={handleKeyPress}
            placeholder="Type your message..."
            disabled={sending}
            className="flex-1"
          />
          <Button 
            onClick={handleSendMessage} 
            disabled={!newMessage.trim() || sending}
            size="sm"
          >
            {sending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </Card>
  )
}
