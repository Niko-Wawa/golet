import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const { applicationId, oldStatus, newStatus } = await req.json();

    // Get application details
    const { data: application, error: appError } = await supabase
      .from('applications')
      .select('*, listing:listings(property_name), tenant:users!applications_user_id_fkey(id, full_name), landlord:listings(landlord_id)')
      .eq('id', applicationId)
      .single();

    if (appError) throw appError;

    const statusMessages: Record<string, string> = {
      accepted: 'Your application has been accepted!',
      rejected: 'Your application status has been updated',
      pending: 'Your application is being reviewed'
    };

    // Notify tenant
    if (newStatus !== oldStatus) {
      await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/send-notification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`
        },
        body: JSON.stringify({
          userId: application.tenant.id,
          type: 'application_status',
          title: 'Application Status Update',
          message: statusMessages[newStatus] || 'Your application status has changed',
          data: {
            applicationId,
            listingId: application.listing_id,
            status: newStatus,
            propertyName: application.listing.property_name
          },
          sendPush: true,
          sendEmail: true
        })
      });
    }

    return new Response(JSON.stringify({ success: true }), {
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
