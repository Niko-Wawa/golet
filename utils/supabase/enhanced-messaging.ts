import { createClient } from './client';
import type { Database } from '@/types_db';

type TypingIndicator = Database['public']['Tables']['typing_indicators']['Row'];
type MessageReaction = Database['public']['Tables']['message_reactions']['Row'];

export async function setTypingIndicator(
  chatRoomId: string,
  userId: string,
  isTyping: boolean
) {
  const supabase = createClient();
  
  if (isTyping) {
    const { data, error } = await supabase
      .from('typing_indicators')
      .upsert({
        chat_room_id: chatRoomId,
        user_id: userId,
        is_typing: true,
        updated_at: new Date().toISOString()
      }, {
        onConflict: 'chat_room_id,user_id'
      })
      .select()
      .single();

    if (error) throw error;
    return data;
  } else {
    const { error } = await supabase
      .from('typing_indicators')
      .delete()
      .eq('chat_room_id', chatRoomId)
      .eq('user_id', userId);

    if (error) throw error;
  }
}

export async function subscribeToTypingIndicators(
  chatRoomId: string,
  callback: (payload: any) => void
) {
  const supabase = createClient();
  
  return supabase
    .channel(`typing:${chatRoomId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'typing_indicators',
        filter: `chat_room_id=eq.${chatRoomId}`
      },
      callback
    )
    .subscribe();
}

export async function addMessageReaction(
  messageId: string,
  userId: string,
  reaction: string
) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('message_reactions')
    .insert({
      message_id: messageId,
      user_id: userId,
      reaction
    })
    .select()
    .single();

  if (error) {
    if (error.code === '23505') {
      return { error: 'Reaction already exists' };
    }
    throw error;
  }
  return data;
}

export async function removeMessageReaction(
  messageId: string,
  userId: string,
  reaction: string
) {
  const supabase = createClient();
  
  const { error } = await supabase
    .from('message_reactions')
    .delete()
    .eq('message_id', messageId)
    .eq('user_id', userId)
    .eq('reaction', reaction);

  if (error) throw error;
}

export async function getMessageReactions(messageId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('message_reactions')
    .select('*, user:users(id, full_name, profile_picture_url)')
    .eq('message_id', messageId);

  if (error) throw error;
  return data;
}

export async function sendMessageWithAttachments(
  chatRoomId: string,
  senderId: string,
  content: string,
  attachments?: Array<{ url: string; type: string; name: string }>
) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('messages')
    .insert({
      chat_room_id: chatRoomId,
      sender_id: senderId,
      content,
      attachments: attachments || [],
      message_type: attachments && attachments.length > 0 ? 'attachment' : 'text'
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function subscribeToMessageReactions(
  messageId: string,
  callback: (payload: any) => void
) {
  const supabase = createClient();
  
  return supabase
    .channel(`reactions:${messageId}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'message_reactions',
        filter: `message_id=eq.${messageId}`
      },
      callback
    )
    .subscribe();
}
