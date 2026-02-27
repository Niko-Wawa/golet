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

    const payload = await req.json();
    console.log('Didit webhook received:', payload);
    
    // Extract data from Didit webhook payload
    // Adjust these fields based on actual Didit webhook structure
    const {
      session_id,
      reference_id: verificationId,
      status: diditStatus,
      user_id: userId,
      verification_data,
      reason
    } = payload;

    // Map Didit status to our status
    let status = 'pending';
    if (diditStatus === 'completed' || diditStatus === 'approved' || diditStatus === 'verified') {
      status = 'verified';
    } else if (diditStatus === 'rejected' || diditStatus === 'failed') {
      status = 'rejected';
    } else if (diditStatus === 'expired') {
      status = 'expired';
    } else if (diditStatus === 'in_progress' || diditStatus === 'pending') {
      status = 'in_progress';
    }

    // Update verification status
    const updateData: any = {
      status,
      provider_verification_id: session_id,
      verification_data: verification_data || {},
      updated_at: new Date().toISOString()
    };

    if (status === 'verified') {
      updateData.verified_at = new Date().toISOString();
      updateData.expires_at = new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(); // 1 year
    } else if (status === 'rejected') {
      updateData.rejection_reason = reason || verification_data?.rejection_reason || 'Verification failed';
    }

    const { error: updateError } = await supabase
      .from('id_verifications')
      .update(updateData)
      .eq('id', verificationId);

    if (updateError) {
      console.error('Error updating verification:', updateError);
      throw updateError;
    }

    // Send notification to user
    if (status === 'verified' || status === 'rejected') {
      await fetch(`${Deno.env.get('SUPABASE_URL')}/functions/v1/send-notification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')}`
        },
        body: JSON.stringify({
          userId,
          type: 'application',
          title: status === 'verified' ? 'ID Verification Complete ✓' : 'ID Verification Failed',
          message: status === 'verified' 
            ? 'Your identity has been successfully verified!' 
            : 'Your ID verification was not successful. Please try again.',
          data: { verificationId, status },
          sendPush: true,
          sendEmail: true
        })
      });
    }

    return new Response(JSON.stringify({ success: true, status }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 200,
    });
  } catch (error) {
    console.error('Webhook error:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      status: 400,
    });
  }
});
