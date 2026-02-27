import { createClient } from '@/utils/supabase/client'

export interface ChatRoom {
  id: string
  application_id: string
  created_at: string
  last_message_at: string | null
  owner_id?: string
  applicant_id?: string
  application?: {
    id: string
    listing_id: string
    user_id: string
    status: string
    listing?: {
      id: string
      title: string
      owner_id: string
      profiles?: {
        full_name: string
      }
    }
    profiles?: {
      full_name: string
    }
  }
}

export interface Message {
  id: string
  chat_room_id: string
  sender_id: string
  content: string
  created_at: string
  read: boolean
  profiles?: {
    full_name: string
  }
}

/**
 * Get or create a chat room for an application
 */
export async function getChatRoomByApplication(applicationId: string): Promise<ChatRoom | null> {
  const supabase = createClient()
  
  try {
    // First try to get existing chat room
    const { data: existingRoom, error: fetchError } = await supabase

      .from('chat_rooms')
      .select(`
        *,
        application:applications!inner(
          id,
          listing_id,
          user_id,
          status,
          listing:listings(
            id,
            title,
            owner_id,
            profiles:profiles!listings_owner_id_fkey(full_name)
          ),
          profiles:profiles!applications_user_id_fkey(full_name)
        )
      `)
      .eq('application_id', applicationId)
      .single()

    if (existingRoom) {
      return existingRoom
    }

    // If not found, fetch application to get owner and applicant IDs
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select(`
        id,
        user_id,
        listing:listings!inner(
          id,
          owner_id
        )
      `)
      .eq('id', applicationId)
      .single()

    if (appError || !application) {
      console.error('Error fetching application:', appError)
      return null
    }

    // Create new chat room with owner and applicant IDs
    const { data: newRoom, error: createError } = await supabase
      .from('chat_rooms')
      .insert({ 
        application_id: applicationId,
        owner_id: application.listing.owner_id,
        applicant_id: application.user_id
      })
      .select(`
        *,
        application:applications!inner(
          id,
          listing_id,
          user_id,
          status,
          listing:listings(
            id,
            title,
            owner_id,
            profiles:profiles!listings_owner_id_fkey(full_name)
          ),
          profiles:profiles!applications_user_id_fkey(full_name)
        )
      `)
      .single()

    if (createError) {
      console.error('Error creating chat room:', createError)
      return null
    }

    return newRoom
  } catch (error) {
    console.error('Error in getChatRoomByApplication:', error)
    return null
  }
}

/**
 * Get a chat room by ID with full details
 */
export async function getChatRoomById(chatRoomId: string): Promise<ChatRoom | null> {
  const supabase = createClient()
  
  try {
    const { data, error } = await supabase
      .from('chat_rooms')
      .select(`
        *,
        application:applications!inner(
          id,
          listing_id,
          user_id,
          status,
          listing:listings(
            id,
            title,
            owner_id,
            profiles:profiles!listings_owner_id_fkey(full_name)
          ),
          profiles:profiles!applications_user_id_fkey(full_name)
        )
      `)
      .eq('id', chatRoomId)
      .single()

    if (error) {
      console.error('Error fetching chat room:', error)
      return null
    }

    return data
  } catch (error) {
    console.error('Error in getChatRoomById:', error)
    return null
  }
}

/**
 * Get all messages for a chat room
 */
export async function getMessages(chatRoomId: string): Promise<Message[]> {
  const supabase = createClient()
  
  try {
    const { data, error } = await supabase
      .from('messages')
      .select(`
        *,
        profiles:profiles!messages_sender_id_fkey(full_name)
      `)
      .eq('chat_room_id', chatRoomId)
      .order('created_at', { ascending: true })

    if (error) {
      console.error('Error fetching messages:', error)
      return []
    }

    return data || []
  } catch (error) {
    console.error('Error in getMessages:', error)
    return []
  }
}

/**
 * Send a new message
 */
export async function sendMessage(
  chatRoomId: string,
  senderId: string,
  content: string
): Promise<Message | null> {
  const supabase = createClient()
  
  try {
    const { data, error } = await supabase
      .from('messages')
      .insert({
        chat_room_id: chatRoomId,
        sender_id: senderId,
        content: content.trim(),
        read: false
      })
      .select(`
        *,
        profiles:profiles!messages_sender_id_fkey(full_name)
      `)
      .single()

    if (error) {
      console.error('Error sending message:', error)
      return null
    }

    // Update last_message_at on chat room
    await supabase
      .from('chat_rooms')
      .update({ last_message_at: new Date().toISOString() })
      .eq('id', chatRoomId)

    return data
  } catch (error) {
    console.error('Error in sendMessage:', error)
    return null
  }
}

/**
 * Mark messages as read
 */
export async function markMessagesAsRead(chatRoomId: string, userId: string): Promise<boolean> {
  const supabase = createClient()
  
  try {
    const { error } = await supabase
      .from('messages')
      .update({ read: true })
      .eq('chat_room_id', chatRoomId)
      .neq('sender_id', userId)
      .eq('read', false)

    if (error) {
      console.error('Error marking messages as read:', error)
      return false
    }

    // Delete chat notifications for this room
    await supabase
      .from('notifications')
      .delete()
      .eq('user_id', userId)
      .eq('type', 'message')
      .like('message', `%${chatRoomId}%`)

    return true
  } catch (error) {
    console.error('Error in markMessagesAsRead:', error)
    return false
  }
}

/**
 * Get unread message count for a user
 */
export async function getUnreadCount(userId: string): Promise<number> {
  const supabase = createClient()
  
  try {
    const { count, error } = await supabase
      .from('messages')
      .select('*', { count: 'exact', head: true })
      .neq('sender_id', userId)
      .eq('read', false)

    if (error) {
      console.error('Error getting unread count:', error)
      return 0
    }

    return count || 0
  } catch (error) {
    console.error('Error in getUnreadCount:', error)
    return 0
  }
}

/**
 * Subscribe to new messages in a chat room
 */
export function subscribeToMessages(
  chatRoomId: string,
  callback: (message: Message) => void
) {
  const supabase = createClient()
  
  const channel = supabase
    .channel(`messages-${chatRoomId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `chat_room_id=eq.${chatRoomId}`
      },
      async (payload) => {
        // Fetch the full message with profile data
        const { data } = await supabase
          .from('messages')
          .select(`
            *,
            profiles:profiles!messages_sender_id_fkey(full_name)
          `)
          .eq('id', payload.new.id)
          .single()

        if (data) {
          callback(data)
        }
      }
    )
    .subscribe()

  return channel
}

/**
 * Get all chat rooms for a user (both as landlord and tenant)
 */
export async function getUserChatRooms(userId: string): Promise<ChatRoom[]> {
  const supabase = createClient()
  
  try {
    const { data, error } = await supabase
      .from('chat_rooms')
      .select(`
        *,
        application:applications!inner(
          id,
          listing_id,
          user_id,
          status,
          listing:listings(
            id,
            title,
            owner_id,
            profiles:profiles!listings_owner_id_fkey(full_name)
          ),
          profiles:profiles!applications_user_id_fkey(full_name)
        )
      `)
      .or(`owner_id.eq.${userId},applicant_id.eq.${userId}`)
      .order('last_message_at', { ascending: false, nullsFirst: false })

    if (error) {
      console.error('Error fetching user chat rooms:', error)
      return []
    }

    return data || []
  } catch (error) {
    console.error('Error in getUserChatRooms:', error)
    return []
  }
}
