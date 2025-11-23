import { createClient } from './client';

export interface Application {
  id?: string;
  listing_id: string;
  user_id?: string;
  status?: string;
  message?: string;
}

// Create application
export async function createApplication(listingId: string, message?: string) {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('applications')
    .insert({
      listing_id: listingId,
      user_id: user.id,
      message,
      status: 'pending'
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Get user's applications
export async function getMyApplications() {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('applications')
    .select(`
      *,
      listing:listings(*, users(full_name, profile_picture_url))
    `)
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

// Get applications for landlord's listings
export async function getApplicationsForMyListings() {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('applications')
    .select(`
      *,
      listing:listings!inner(*),
      user:users(full_name, email, phone, profile_picture_url)
    `)
    .eq('listing.user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

// Update application status
export async function updateApplicationStatus(
  applicationId: string,
  status: 'pending' | 'accepted' | 'rejected'
) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('applications')
    .update({ status })
    .eq('id', applicationId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Withdraw application
export async function withdrawApplication(applicationId: string) {
  const supabase = createClient();

  const { error } = await supabase
    .from('applications')
    .delete()
    .eq('id', applicationId);

  if (error) throw error;
}

// Send message
export async function sendMessage(applicationId: string, content: string) {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('messages')
    .insert({
      application_id: applicationId,
      sender_id: user.id,
      content
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Get messages for application
export async function getMessages(applicationId: string) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('messages')
    .select(`
      *,
      sender:users(full_name, profile_picture_url)
    `)
    .eq('application_id', applicationId)
    .order('created_at', { ascending: true });

  if (error) throw error;
  return data;
}

// Mark messages as read
export async function markMessagesAsRead(applicationId: string) {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('messages')
    .update({ read: true })
    .eq('application_id', applicationId)
    .neq('sender_id', user.id);

  if (error) throw error;
}

// Subscribe to new messages (real-time)
export function subscribeToMessages(
  applicationId: string,
  callback: (message: any) => void
) {
  const supabase = createClient();

  const channel = supabase
    .channel(`messages:${applicationId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'messages',
        filter: `application_id=eq.${applicationId}`
      },
      (payload) => {
        callback(payload.new);
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
