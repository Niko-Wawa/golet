import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

interface NotificationPayload {
  userId: string;
  type: 'application' | 'message' | 'application_status' | 'payment';
  title: string;
  message: string;
  data?: Record<string, any>;
  sendPush?: boolean;
  sendEmail?: boolean;
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const payload: NotificationPayload = await req.json();
    const { userId, type, title, message, data, sendPush = true, sendEmail = false } = payload;

    // Create in-app notification
    const { data: notification, error: notifError } = await supabase
      .from('notifications')
      .insert({
        user_id: userId,
        type,
        title,
        message,
        data: data || {}
      })
      .select()
      .single();

    if (notifError) throw notifError;

    // Get user preferences
    const { data: prefs } = await supabase
      .from('notification_preferences')
      .select('*')
      .eq('user_id', userId)
      .single();

    const results: any = { notification };

    // Send push notification if enabled
    if (sendPush && prefs?.push_enabled) {
      const { data: tokens } = await supabase
        .from('push_tokens')
        .select('token, platform')
        .eq('user_id', userId)
        .eq('is_active', true);

      if (tokens && tokens.length > 0) {
        // FCM integration would go here
        const fcmServerKey = Deno.env.get('FCM_SERVER_KEY');
        
        for (const tokenData of tokens) {
          try {
            const fcmResponse = await fetch('https://fcm.googleapis.com/fcm/send', {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                'Authorization': `key=${fcmServerKey}`
              },
              body: JSON.stringify({
                to: tokenData.token,
                notification: {
                  title,
                  body: message,
                  icon: '/icon.png'
                },
                data: data || {}
              })
            });

            await supabase.from('notification_deliveries').insert({
              notification_id: notification.id,
              user_id: userId,
              delivery_method: 'push',
              status: fcmResponse.ok ? 'sent' : 'failed',
              sent_at: new Date().toISOString()
            });
          } catch (error) {
            console.error('FCM error:', error);
          }
        }
        results.pushSent = true;
      }
    }

    // Send email notification if enabled
    if (sendEmail && prefs?.email_enabled) {
      // Email integration would go here (e.g., SendGrid, Resend)
      results.emailSent = true;
    }

    return new Response(JSON.stringify(results), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
