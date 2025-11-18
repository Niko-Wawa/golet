import { createClient } from './client';

export interface UserProfile {
  id?: string;
  email?: string;
  full_name?: string;
  phone?: string;
  date_of_birth?: string;
  profile_picture_url?: string;
  bio?: string;
  is_verified?: boolean;
  verification_status?: string;
}

// Get current user profile
export async function getUserProfile() {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', user.id)
    .single();

  if (error) throw error;
  return data;
}

// Update user profile
export async function updateUserProfile(updates: Partial<UserProfile>) {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('users')
    .update(updates)
    .eq('id', user.id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Upload profile picture
export async function uploadProfilePicture(file: File) {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const fileExt = file.name.split('.').pop();
  const fileName = `${user.id}/avatar.${fileExt}`;

  // Delete old profile picture if exists
  await supabase.storage
    .from('profiles')
    .remove([fileName]);

  // Upload new picture
  const { data, error } = await supabase.storage
    .from('profiles')
    .upload(fileName, file, {
      upsert: true
    });

  if (error) throw error;

  // Get public URL
  const { data: { publicUrl } } = supabase.storage
    .from('profiles')
    .getPublicUrl(fileName);

  // Update user profile with new URL
  await updateUserProfile({ profile_picture_url: publicUrl });

  return publicUrl;
}

// Check if profile is complete
export async function checkProfileCompletion() {
  const profile = await getUserProfile();
  
  const requiredFields = ['full_name', 'phone', 'date_of_birth'];
  const completed = requiredFields.every(field => 
    profile[field as keyof UserProfile]
  );

  return { completed, profile };
}

// Get another user's public profile
export async function getPublicProfile(userId: string) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('users')
    .select('id, full_name, profile_picture_url, bio, is_verified')
    .eq('id', userId)
    .single();

  if (error) throw error;
  return data;
}

// Update email
export async function updateEmail(newEmail: string) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.updateUser({
    email: newEmail
  });

  if (error) throw error;
  return data;
}

// Update password
export async function updatePassword(newPassword: string) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.updateUser({
    password: newPassword
  });

  if (error) throw error;
  return data;
}

// Delete account
export async function deleteAccount() {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Delete user data (cascades to all related tables)
  const { error: deleteError } = await supabase
    .from('users')
    .delete()
    .eq('id', user.id);

  if (deleteError) throw deleteError;

  // Sign out
  await supabase.auth.signOut();
}
