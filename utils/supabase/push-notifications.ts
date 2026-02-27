import { createClient } from './client';
import type { Database } from '@/types_db';

type PushToken = Database['public']['Tables']['push_tokens']['Row'];
type NotificationPreferences = Database['public']['Tables']['notification_preferences']['Row'];

export async function registerPushToken(
  userId: string,
  token: string,
  platform: 'web' | 'android' | 'ios',
  deviceInfo?: Record<string, any>
) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('push_tokens')
    .upsert({
      user_id: userId,
      token,
      platform,
      device_info: deviceInfo || {},
      last_used_at: new Date().toISOString(),
      is_active: true
    }, {
      onConflict: 'user_id,token'
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function unregisterPushToken(userId: string, token: string) {
  const supabase = createClient();
  
  const { error } = await supabase
    .from('push_tokens')
    .update({ is_active: false })
    .eq('user_id', userId)
    .eq('token', token);

  if (error) throw error;
}

export async function getUserPushTokens(userId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('push_tokens')
    .select('*')
    .eq('user_id', userId)
    .eq('is_active', true);

  if (error) throw error;
  return data;
}

export async function getNotificationPreferences(userId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (error) {
    if (error.code === 'PGRST116') {
      return await createDefaultNotificationPreferences(userId);
    }
    throw error;
  }
  return data;
}

export async function updateNotificationPreferences(
  userId: string,
  preferences: Partial<NotificationPreferences>
) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('notification_preferences')
    .upsert({
      user_id: userId,
      ...preferences,
      updated_at: new Date().toISOString()
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

async function createDefaultNotificationPreferences(userId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('notification_preferences')
    .insert({
      user_id: userId,
      push_enabled: true,
      email_enabled: true,
      application_updates: true,
      message_notifications: true,
      payment_notifications: true,
      marketing_notifications: false
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// FCM integration
export async function sendPushNotification(
  userId: string,
  title: string,
  body: string,
  data?: Record<string, any>
) {
  const tokens = await getUserPushTokens(userId);
  const preferences = await getNotificationPreferences(userId);

  if (!preferences.push_enabled || tokens.length === 0) {
    return { sent: false, reason: 'Push notifications disabled or no tokens' };
  }

  // This would integrate with FCM API
  // For now, return a mock response
  return {
    sent: true,
    tokens: tokens.map(t => t.token),
    messageId: `msg_${Date.now()}`
  };
}
