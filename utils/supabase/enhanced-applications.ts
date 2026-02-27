import { createClient } from './client';
import type { Database } from '@/types_db';

type Application = Database['public']['Tables']['applications']['Row'];

/**
 * Update application status and trigger notifications
 */
export async function updateApplicationStatus(
  applicationId: string,
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn',
  notes?: string
) {
  const supabase = createClient();
  
  const updateData: any = {
    status,
    updated_at: new Date().toISOString()
  };

  if (status === 'accepted' || status === 'rejected') {
    updateData.reviewed_at = new Date().toISOString();
  }

  if (notes) {
    updateData.notes = notes;
  }

  const { data, error } = await supabase
    .from('applications')
    .update(updateData)
    .eq('id', applicationId)
    .select(`
      *,
      listing:listings(property_name, user_id),
      user:users(full_name, email)
    `)
    .single();

  if (error) throw error;

  // Trigger push notification via edge function
  if (data) {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/send-notification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          userId: data.user_id,
          type: 'application_status',
          title: status === 'accepted' ? 'Application Accepted! 🎉' : 'Application Update',
          message: `Your application status has been updated to: ${status}`,
          data: {
            applicationId: data.id,
            listingId: data.listing_id,
            status
          },
          sendPush: true
        })
      });
    } catch (error) {
      console.error('Failed to send push notification:', error);
    }
  }

  return data;
}

/**
 * Get applications for a listing (landlord view)
 */
export async function getListingApplications(listingId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('applications')
    .select(`
      *,
      user:users(
        id,
        full_name,
        avatar_url,
        occupation,
        bio,
        verified,
        smoker,
        pets
      ),
      chat_room:chat_rooms(id)
    `)
    .eq('listing_id', listingId)
    .order('position', { ascending: true })
    .order('applied_at', { ascending: false });

  if (error) throw error;
  return data;
}

/**
 * Get user's applications (tenant view)
 */
export async function getUserApplications(userId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('applications')
    .select(`
      *,
      listing:listings(
        id,
        property_name,
        property_type,
        monthly_rent,
        images,
        address,
        city,
        user_id
      ),
      chat_room:chat_rooms(id)
    `)
    .eq('user_id', userId)
    .order('applied_at', { ascending: false });

  if (error) throw error;
  return data;
}

/**
 * Create application and chat room
 */
export async function createApplication(
  listingId: string,
  userId: string,
  message?: string,
  sharedDocuments?: any[]
) {
  const supabase = createClient();
  
  // Check if application already exists
  const { data: existing } = await supabase
    .from('applications')
    .select('id')
    .eq('listing_id', listingId)
    .eq('user_id', userId)
    .single();

  if (existing) {
    throw new Error('You have already applied to this listing');
  }

  // Get listing owner
  const { data: listing } = await supabase
    .from('listings')
    .select('user_id')
    .eq('id', listingId)
    .single();

  if (!listing) throw new Error('Listing not found');

  // Get current max position for this listing
  const { data: maxPos } = await supabase
    .from('applications')
    .select('position')
    .eq('listing_id', listingId)
    .order('position', { ascending: false })
    .limit(1)
    .single();

  const position = (maxPos?.position || 0) + 1;

  // Create application
  const { data: application, error: appError } = await supabase
    .from('applications')
    .insert({
      listing_id: listingId,
      user_id: userId,
      position,
      notes: message,
      shared_documents: sharedDocuments || []
    })
    .select()
    .single();

  if (appError) throw appError;

  // Create chat room
  const { data: chatRoom, error: chatError } = await supabase
    .from('chat_rooms')
    .insert({
      application_id: application.id,
      owner_id: listing.user_id,
      applicant_id: userId
    })
    .select()
    .single();

  if (chatError) throw chatError;

  return { application, chatRoom };
}

/**
 * Withdraw application
 */
export async function withdrawApplication(applicationId: string, userId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('applications')
    .update({
      status: 'withdrawn',
      updated_at: new Date().toISOString()
    })
    .eq('id', applicationId)
    .eq('user_id', userId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

/**
 * Get application statistics for a user
 */
export async function getApplicationStats(userId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('applications')
    .select('status')
    .eq('user_id', userId);

  if (error) throw error;

  const stats = {
    total: data.length,
    pending: data.filter(a => a.status === 'pending').length,
    accepted: data.filter(a => a.status === 'accepted').length,
    rejected: data.filter(a => a.status === 'rejected').length,
    withdrawn: data.filter(a => a.status === 'withdrawn').length
  };

  return stats;
}
