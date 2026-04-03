/**
 * USER PROFILE UTILITIES
 * 
 * PURPOSE: Helper functions for user profile operations
 * 
 * SOURCES:
 * - Supabase Database API: https://supabase.com/docs/reference/javascript/select
 * - Supabase Storage API: https://supabase.com/docs/reference/javascript/storage-from-upload
 * - Supabase Auth API: https://supabase.com/docs/reference/javascript/auth-updateuser
 * 
 * PERSONAL IMPLEMENTATION:
 * - I created these utility functions for common user profile operations
 * - Simplified API for getting, updating, and managing user profiles
 * - Integrated with Supabase Storage for profile pictures
 * - Added profile completion checking for onboarding flow
 * 
 * AI ASSISTANCE:
 * - ChatGPT helped with TypeScript interface design
 * - Got guidance on Supabase Storage file upload patterns
 * - Learned about cascading deletes for account deletion
 * 
 * FUNCTIONS:
 * - getUserProfile: Get current user's profile
 * - updateUserProfile: Update profile fields
 * - uploadProfilePicture: Upload and set profile picture
 * - checkProfileCompletion: Verify required fields are filled
 * - getPublicProfile: Get another user's public info
 * - updateEmail: Change user email
 * - updatePassword: Change user password
 * - deleteAccount: Delete user account and all data
 */

import { createClient } from './client';

// PERSONAL: User profile interface
// PURPOSE: Type definition for user profile data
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

// PERSONAL: Get current authenticated user's profile
// SOURCE: Supabase select - https://supabase.com/docs/reference/javascript/select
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

// PERSONAL: Update user profile fields
// SOURCE: Supabase update - https://supabase.com/docs/reference/javascript/update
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

// PERSONAL: Upload profile picture to Supabase Storage
// SOURCE: Supabase Storage - https://supabase.com/docs/reference/javascript/storage-from-upload
// ADAPTATION: I implemented automatic old file deletion and URL update
export async function uploadProfilePicture(file: File) {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const fileExt = file.name.split('.').pop();
  const fileName = `${user.id}/avatar.${fileExt}`;

  // PERSONAL: Delete old profile picture if exists (prevents storage bloat)
  await supabase.storage
    .from('profiles')
    .remove([fileName]);

  // EXTERNAL: Upload new picture to Supabase Storage
  const { data, error } = await supabase.storage
    .from('profiles')
    .upload(fileName, file, {
      upsert: true
    });

  if (error) throw error;

  // EXTERNAL: Get public URL for the uploaded file
  const { data: { publicUrl } } = supabase.storage
    .from('profiles')
    .getPublicUrl(fileName);

  // PERSONAL: Update user profile with new URL
  await updateUserProfile({ profile_picture_url: publicUrl });

  return publicUrl;
}

// PERSONAL: Check if user profile is complete
// PURPOSE: Used in onboarding flow to determine if profile setup is needed
export async function checkProfileCompletion() {
  const profile = await getUserProfile();
  
  // PERSONAL: Define required fields for complete profile
  const requiredFields = ['full_name', 'phone', 'date_of_birth'];
  const completed = requiredFields.every(field => 
    profile[field as keyof UserProfile]
  );

  return { completed, profile };
}

// PERSONAL: Get another user's public profile information
// PURPOSE: View other users' profiles (landlords, potential roommates)
// ADAPTATION: Only returns public fields, not sensitive data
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

// PERSONAL: Update user email address
// SOURCE: Supabase Auth updateUser - https://supabase.com/docs/reference/javascript/auth-updateuser
export async function updateEmail(newEmail: string) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.updateUser({
    email: newEmail
  });

  if (error) throw error;
  return data;
}

// PERSONAL: Update user password
// SOURCE: Supabase Auth updateUser
export async function updatePassword(newPassword: string) {
  const supabase = createClient();

  const { data, error } = await supabase.auth.updateUser({
    password: newPassword
  });

  if (error) throw error;
  return data;
}

// PERSONAL: Delete user account and all associated data
// SOURCE: Supabase delete - https://supabase.com/docs/reference/javascript/delete
// CRITICAL: Cascading deletes remove all user data (listings, applications, etc.)
export async function deleteAccount() {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // PERSONAL: Delete user data (cascades to all related tables via database constraints)
  const { error: deleteError } = await supabase
    .from('users')
    .delete()
    .eq('id', user.id);

  if (deleteError) throw deleteError;

  // PERSONAL: Sign out after account deletion
  await supabase.auth.signOut();
}

/**
 * REFERENCES FOR THIS FILE:
 * 
 * Documentation:
 * - Supabase Database API: https://supabase.com/docs/reference/javascript/select
 * - Supabase Storage API: https://supabase.com/docs/reference/javascript/storage-from-upload
 * - Supabase Auth API: https://supabase.com/docs/reference/javascript/auth-updateuser
 * 
 * AI Assistance:
 * - ChatGPT: TypeScript interface design for UserProfile
 * - ChatGPT: File upload patterns for Supabase Storage
 * - ChatGPT: Cascading delete behavior
 * 
 * Personal Implementation:
 * - Created simplified API for common user operations
 * - Implemented automatic old file deletion for profile pictures
 * - Added profile completion checking for onboarding
 * - Designed public profile view with limited fields
 * - Integrated storage upload with database update
 */
