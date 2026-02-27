/**
 * SUPABASE API CLIENT - AUTHENTICATION & DATABASE OPERATIONS
 * 
 * PURPOSE: Centralized API wrapper for all Supabase operations
 * This file contains all authentication, user profile, application, and listing operations
 * 
 * SOURCES:
 * - Supabase Auth API: https://supabase.com/docs/reference/javascript/auth-signup
 * - Supabase Database API: https://supabase.com/docs/reference/javascript/select
 * - Supabase RLS: https://supabase.com/docs/guides/auth/row-level-security
 * 
 * PERSONAL IMPLEMENTATION:
 * - I created this wrapper to centralize all Supabase operations
 * - Added comprehensive error handling and validation
 * - Implemented user-friendly error messages
 * - Created helper functions for common operations
 * - Removed API routes to enable Next.js static export for Capacitor
 * 
 * AI ASSISTANCE:
 * - ChatGPT helped me understand Supabase error codes and handling
 * - Got guidance on TypeScript typing for Supabase responses
 * - Learned about RPC functions for custom database operations
 * - Helped with validation patterns for email, phone, password
 * 
 * CRITICAL ADAPTATION:
 * - Migrated from Next.js API routes to direct client calls
 * - This was necessary for Capacitor static export compatibility
 * - All operations now happen client-side with RLS for security
 * 
 * FUNCTIONS INCLUDED:
 * - Authentication: signup, signin, signout, OTP verification, password reset
 * - User Profile: create, read, update, check completion
 * - Applications: create, read, update status, withdraw
 * - Listings: like/unlike, check if liked, get liked listings
 * - Document Sharing: submit applications with documents
 */

// PERSONAL: My database type definitions
import { Database } from '@/types_db';

// EXTERNAL: Supabase types - https://supabase.com/docs/reference/javascript
import {
  Provider,
  SignInWithPasswordCredentials,
  SignUpWithPasswordCredentials,
  SupabaseClient
} from '@supabase/supabase-js';

// PERSONAL: My helper utilities
import { getURL } from '@/utils/helpers';
import { UserForm } from '@/schemas/user';

// PERSONAL: Factory function to create API client with Supabase instance
// PATTERN: This allows me to inject the Supabase client for testing and flexibility
// AI SOURCE: ChatGPT suggested this factory pattern for better testability
export const createApiClient = (supabase: SupabaseClient<Database>) => {
  if (!supabase) {
    throw new Error('Supabase client is required');
  }

  // PERSONAL: Helper function to check if user exists
  // PURPOSE: Prevent duplicate signups and provide better error messages
  // AI SOURCE: ChatGPT helped me design this fallback pattern
  const checkUserExists = async (email: string): Promise<boolean> => {
    if (!email || typeof email !== 'string') {
      throw new Error('Valid email is required to check user existence');
    }

    try {
      console.log('Checking if user exists for email:', email);

      // PERSONAL: Try to use custom RPC function if available
      // SOURCE: Supabase RPC - https://supabase.com/docs/reference/javascript/rpc
      // This is a safe way to check without exposing user data
      const { data, error } = await supabase.rpc('check_user_exists', {
        email_to_check: email
      });

      if (error) {
        // PERSONAL: Fallback method if RPC function doesn't exist
        // AI SOURCE: ChatGPT suggested this clever workaround
        console.log('RPC function not available, using alternative method');

        // ADAPTATION: Try to sign in with dummy password to check if user exists
        // This will fail but the error message tells us if user exists
        try {
          await supabase.auth.signInWithPassword({
            email,
            password: 'dummy_password_for_check_only'
          });
          // If this succeeds (unlikely), user exists
          return true;
        } catch (signInError: any) {
          // PERSONAL: Parse error message to determine user existence
          if (signInError?.message?.includes('Invalid login credentials')) {
            // User exists but password is wrong
            return true;
          } else if (signInError?.message?.includes('Email not confirmed')) {
            // User exists but email not confirmed
            return true;
          } else {
            // User likely doesn't exist
            return false;
          }
        }
      }

      return !!data;
    } catch (error) {
      console.error('Error checking user existence:', error);
      // PERSONAL: Fail gracefully - assume user doesn't exist to allow signup attempt
      return false;
    }
  };

  // ==================== AUTHENTICATION FUNCTIONS ====================
  
  // PERSONAL: Password-based signup function
  // SOURCE: Supabase Auth signup - https://supabase.com/docs/reference/javascript/auth-signup
  // PURPOSE: Create new user account with email/password
  const passwordSignup = async (creds: SignUpWithPasswordCredentials) => {
    if (!creds) {
      throw new Error('Credentials are required for signup');
    }

    // PERSONAL: Handle both email and phone signup (Supabase supports both)
    const email = 'email' in creds ? creds.email : undefined;
    const phone = 'phone' in creds ? creds.phone : undefined;
    const password = creds.password;

    // PERSONAL: Validation checks
    if (!email && !phone) {
      throw new Error('Valid email or phone is required for signup');
    }

    if (!password || typeof password !== 'string') {
      throw new Error('Valid password is required for signup');
    }

    // EXTERNAL: Supabase requires minimum 6 characters
    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters long');
    }

    try {
      // PERSONAL: Prepare signup data
      const signUpData: any = { password };
      if (email) signUpData.email = email;
      if (phone) signUpData.phone = phone;

      console.log('Attempting signup for:', email || phone);

      // EXTERNAL: Call Supabase signup API
      // PERSONAL: I configured emailRedirectTo for email verification callback
      const res = await supabase.auth.signUp({
        ...signUpData,
        options: {
          emailRedirectTo: `${getURL()}/auth/callback`
        }
      });

      if (res.error) {
        // PERSONAL: Handle specific error cases with user-friendly messages
        // AI SOURCE: ChatGPT helped me identify common Supabase error messages
        if (res.error.message.includes('User already registered')) {
          throw new Error('An account with this email already exists. Please sign in instead.');
        } else if (res.error.message.includes('Email not confirmed')) {
          throw new Error('Please check your email and click the confirmation link to complete your registration.');
        } else if (res.error.message.includes('Signup disabled')) {
          throw new Error('Signup is currently disabled. Please contact support.');
        } else if (res.error.message.includes('Invalid email')) {
          throw new Error('Please enter a valid email address.');
        } else {
          throw res.error;
        }
      }

      return res.data;
    } catch (error) {
      console.error('Error in passwordSignup:', error);
      throw error;
    }
  };

  // PERSONAL: OTP verification function for email confirmation
  // SOURCE: Supabase OTP verification - https://supabase.com/docs/reference/javascript/auth-verifyotp
  // PURPOSE: Verify the 8-digit code sent to user's email
  // ADAPTATION: Changed from 6-digit to 8-digit (Supabase default)
  const verifyOtp = async (email: string, token: string) => {
    if (!email || typeof email !== 'string') {
      throw new Error('Valid email is required for OTP verification');
    }

    if (!token || typeof token !== 'string') {
      throw new Error('Valid token is required for OTP verification');
    }

    try {
      // CRITICAL: Use type 'signup' for email verification after signup
      // SOURCE: Supabase docs specify different types for different OTP flows
      const res = await supabase.auth.verifyOtp({
        email,
        token,
        type: 'signup'
      });

      if (res.error) {
        // Handle specific error cases with better messages
        if (res.error.message.includes('Invalid OTP') || res.error.message.includes('invalid')) {
          throw new Error('Invalid verification code. Please check your email and try again.');
        } else if (res.error.message.includes('Token expired') || res.error.message.includes('expired')) {
          throw new Error('Verification code has expired. Please request a new one.');
        } else if (res.error.message.includes('Email not confirmed')) {
          throw new Error('Email not confirmed. Please check your email and click the confirmation link.');
        } else {
          throw res.error;
        }
      }

      return res.data;
    } catch (error) {
      console.error('Error in verifyOtp:', error);
      throw error;
    }
  };

  // PERSONAL: Password-based signin function
  // SOURCE: Supabase Auth signin - https://supabase.com/docs/reference/javascript/auth-signinwithpassword
  // PURPOSE: Authenticate existing user with email/password
  const passwordSignin = async (creds: SignInWithPasswordCredentials) => {
    if (!creds) {
      throw new Error('Credentials are required for signin');
    }

    // PERSONAL: Handle both email and phone signin
    const email = 'email' in creds ? creds.email : undefined;
    const phone = 'phone' in creds ? creds.phone : undefined;
    const password = creds.password;

    if (!email && !phone) {
      throw new Error('Valid email or phone is required for signin');
    }

    if (!password || typeof password !== 'string') {
      throw new Error('Valid password is required for signin');
    }

    try {
      // PERSONAL: Prepare signin data
      const signInData: any = { password };
      if (email) signInData.email = email;
      if (phone) signInData.phone = phone;

      // EXTERNAL: Call Supabase signin API
      const res = await supabase.auth.signInWithPassword(signInData);
      
      if (res.error) {
        // PERSONAL: Handle specific error cases with user-friendly messages
        if (res.error.message.includes('Invalid login credentials')) {
          throw new Error('Invalid email or password. Please try again.');
        } else if (res.error.message.includes('Email not confirmed')) {
          // CRITICAL: Create a specific error code for unconfirmed email
          // This allows the UI to redirect to email verification
          const error = new Error('Please verify your email address to complete your registration.');
          (error as any).code = 'email_not_confirmed';
          throw error;
        } else {
          throw res.error;
        }
      }
      return res.data;
    } catch (error) {
      console.error('Error in passwordSignin:', error);
      throw error;
    }
  };

  // PERSONAL: Password reset function
  // SOURCE: Supabase password reset - https://supabase.com/docs/reference/javascript/auth-resetpasswordforemail
  // PURPOSE: Send password reset email to user
  const passwordReset = async (email: string) => {
    if (!email || typeof email !== 'string') {
      throw new Error('Valid email is required for password reset');
    }

    try {
      // EXTERNAL: Call Supabase password reset API
      // PERSONAL: I configured redirectTo for the reset callback
      const res = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: getURL('/api/reset_password')
      });
      
      if (res.error) {
        // PERSONAL: User-friendly error messages
        if (res.error.message.includes('User not found')) {
          throw new Error('No account found with this email address.');
        } else {
          throw res.error;
        }
      }
      return res.data;
    } catch (error) {
      console.error('Error in passwordReset:', error);
      throw error;
    }
  };

  // PERSONAL: Resend email verification function
  // SOURCE: Supabase OTP resend - https://supabase.com/docs/reference/javascript/auth-resend
  // PURPOSE: Send a new verification email to unverified users
  // AI SOURCE: ChatGPT helped me design this fallback pattern
  const resendEmailVerification = async (email: string) => {
    if (!email || typeof email !== 'string') {
      throw new Error('Valid email is required for email verification');
    }

    try {
      // ADAPTATION: Use signInWithOtp for unverified users
      // This works better than resend() for users who haven't verified yet
      const res = await supabase.auth.signInWithOtp({
        email: email,
        options: {
          shouldCreateUser: false, // CRITICAL: Don't create a new user
          emailRedirectTo: getURL('/api/auth_callback')
        }
      });
      
      if (res.error) {
        // PERSONAL: Handle different error scenarios
        if (res.error.message.includes('User not found')) {
          throw new Error('No account found with this email address.');
        } else if (res.error.message.includes('Signup disabled')) {
          // PERSONAL: Fallback to resend method if signInWithOtp fails
          const resendRes = await supabase.auth.resend({
            type: 'signup',
            email: email,
            options: {
              emailRedirectTo: getURL('/api/auth_callback')
            }
          });
          
          if (resendRes.error) {
            throw resendRes.error;
          }
          return resendRes.data;
        } else {
          throw res.error;
        }
      }
      return res.data;
    } catch (error) {
      console.error('Error in resendEmailVerification:', error);
      throw error;
    }
  };

  const passwordUpdate = async (password: string) => {
    if (!password || typeof password !== 'string') {
      throw new Error('Valid password is required for password update');
    }

    if (password.length < 6) {
      throw new Error('Password must be at least 6 characters long');
    }

    try {
      const res = await supabase.auth.updateUser({ password });
      if (res.error) {
        if (res.error.message.includes('Password should be at least')) {
          throw new Error('Password must be at least 6 characters long.');
        } else {
          throw res.error;
        }
      }
      return res.data;
    } catch (error) {
      console.error('Error in passwordUpdate:', error);
      throw error;
    }
  };

  // PERSONAL: OAuth signin function (Google, GitHub, etc.)
  // SOURCE: Supabase OAuth - https://supabase.com/docs/guides/auth/social-login
  // PURPOSE: Allow users to sign in with third-party providers
  // ADAPTATION: I configured Google OAuth in my Supabase project
  const oauthSignin = async (provider: Provider) => {
    if (!provider || typeof provider !== 'string') {
      throw new Error('Valid provider is required for OAuth signin');
    }

    // PERSONAL: List of providers I've configured
    const validProviders = ['google', 'github', 'facebook', 'twitter'];
    if (!validProviders.includes(provider)) {
      throw new Error(`Invalid provider. Supported providers: ${validProviders.join(', ')}`);
    }

    try {
      // EXTERNAL: Call Supabase OAuth API
      // PERSONAL: I configured redirectTo for OAuth callback
      const res = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: getURL('/api/auth_callback')
        }
      });
      if (res.error) throw res.error;
      return res.data;
    } catch (error) {
      console.error('Error in oauthSignin:', error);
      throw error;
    }
  };

  // PERSONAL: Sign out function
  // SOURCE: Supabase signout - https://supabase.com/docs/reference/javascript/auth-signout
  // PURPOSE: Clear user session and sign out
  const signOut = async () => {
    try {
      const res = await supabase.auth.signOut();
      if (res.error) throw res.error;
      return res;
    } catch (error) {
      console.error('Error in signOut:', error);
      throw error;
    }
  };

  // ==================== USER PROFILE FUNCTIONS ====================

  const createUserProfile = async (userData: UserForm & { email: string }, user?: any) => {
    if (!userData) {
      throw new Error('User data is required');
    }

    if (!userData.email || typeof userData.email !== 'string') {
      throw new Error('Valid email is required');
    }

    if (!userData.first_name || typeof userData.first_name !== 'string') {
      throw new Error('First name is required');
    }

    if (!userData.last_name || typeof userData.last_name !== 'string') {
      throw new Error('Last name is required');
    }

    console.log('createUserProfile called with:', userData);

    try {
      // User must be provided - no fallback auth calls
      if (!user) throw new Error('User not authenticated');
      const currentUser = user;

      // Check if profile already exists
      const { data: existingProfile, error: profileError } = await supabase
        .from('users')
        .select('id, first_name, last_name')
        .eq('id', currentUser.id)
        .single();

      if (profileError && profileError.code !== 'PGRST116') {
        // PGRST116 means no rows returned, which is expected for new users
        console.error('Error checking existing profile:', profileError);
        throw new Error(`Failed to check existing profile: ${profileError.message}`);
      }

      if (existingProfile) {
        console.log('Profile already exists, updating:', existingProfile);

        // If profile exists but is incomplete (only has basic fields from trigger),
        // we should still allow the update
        if (!existingProfile.first_name || !existingProfile.last_name) {
          console.log('Profile exists but is incomplete, proceeding with update');
        } else {
          console.log('Profile is complete, updating with new data');
        }
      } else {
        console.log('Creating new profile for user:', user.id);
      }

      // Convert DD/MM/YYYY to YYYY-MM-DD for database
      let formattedDateOfBirth = null;
      if (userData.date_of_birth) {
        try {
          const [day, month, year] = userData.date_of_birth.split('/');
          if (day && month && year) {
            // Format as YYYY-MM-DD for PostgreSQL date type
            formattedDateOfBirth = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
          }
        } catch (error) {
          console.warn('Invalid date format, using null:', userData.date_of_birth);
        }
      }

      // Get email from user object or userData
      const userEmail = userData.email || currentUser.email || currentUser.user_metadata?.email;
      
      if (!userEmail) {
        console.error('No email found in userData or currentUser:', { userData, currentUser });
        throw new Error('Email is required to create user profile');
      }

      const profileData = {
        id: currentUser.id,
        email: userEmail,
        first_name: userData.first_name,
        last_name: userData.last_name,
        full_name: `${userData.first_name} ${userData.last_name}`,
        phone: userData.phone || undefined,
        bio: userData.bio || undefined,
        avatar_id: userData.avatar_id || undefined,
        date_of_birth: formattedDateOfBirth,
        occupation: userData.occupation || undefined,
        marital_status: userData.marital_status || undefined,
        gender: userData.gender || undefined,
        smoker: userData.smoker || false,
        pets: userData.pets || false,
        verified: false,
        successful_applications: [],
        rejected_applications: [],
        pending_applications: [],
        owned_listings: [],
        liked_listings: [],
        uploaded_documents: [],
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      console.log('Profile data to insert:', JSON.stringify(profileData));

      const { data, error } = await supabase
        .from('users')
        .upsert(profileData)
        .select();

      console.log('Upsert result:', { data, error });

      if (error) {
        console.error('Database error:', error);
        throw new Error(`Failed to create user profile: ${error.message}`);
      }

      if (!data || data.length === 0) {
        console.error('No data returned from upsert');
        throw new Error('Failed to create user profile: No data returned');
      }

      console.log('Profile created successfully:', data);
      return { success: true, data: data[0] };
    } catch (error) {
      console.error('Error in createUserProfile:', error);
      throw error;
    }
  };

  const checkProfileCompletion = async (user?: any): Promise<{ completed: boolean; profile?: any }> => {
    try {
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('checkProfileCompletion called without user parameter');
        return { completed: false };
      }
      const currentUser = user;

      if (!currentUser) {
        return { completed: false };
      }

      const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', currentUser.id)
        .single();

      if (profileError) {
        // PGRST116 means no rows returned (profile doesn't exist)
        if (profileError.code === 'PGRST116') {
          return { completed: false };
        }
        console.error('Error checking profile completion:', profileError);
        return { completed: false };
      }

      // Check if profile has required fields
      const hasRequiredFields = profile &&
        profile.first_name &&
        profile.last_name &&
        profile.phone &&
        profile.bio &&
        profile.occupation &&
        profile.date_of_birth;

      return {
        completed: !!hasRequiredFields,
        profile: hasRequiredFields ? profile : null
      };
    } catch (error) {
      console.error('Error in checkProfileCompletion:', error);
      return { completed: false };
    }
  };

  // Application functions
  const applyToProperty = async (listingId: string, notes?: string, user?: any) => {
    if (!listingId || typeof listingId !== 'string') {
      throw new Error('Valid listing ID is required');
    }

    try {
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('applyToProperty called without user parameter');
        throw new Error('User not authenticated');
      }
      const currentUser = user;

      console.log('Applying to property:', { listingId, userId: currentUser.id, notes });

      // Check if application already exists
      const { data: existing } = await supabase
        .from('applications')
        .select('id')
        .eq('listing_id', listingId)
        .eq('user_id', currentUser.id)
        .single();

      if (existing) {
        throw new Error('You have already applied to this listing');
      }

      // Get listing owner
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .select('user_id')
        .eq('id', listingId)
        .single();

      if (listingError || !listing) {
        throw new Error('Listing not found');
      }

      // Get current max position for this listing
      const { data: maxPos } = await supabase
        .from('applications')
        .select('position')
        .eq('listing_id', listingId)
        .order('position', { ascending: false })
        .limit(1)
        .single();

      const position = (maxPos?.position || 0) + 1;

      // Create application - this will trigger the notification
      const { data: application, error: appError } = await supabase
        .from('applications')
        .insert({
          listing_id: listingId,
          user_id: currentUser.id,
          position,
          notes: notes,
          shared_documents: []
        })
        .select()
        .single();

      if (appError) {
        console.error('Error creating application:', appError);
        throw new Error(appError.message);
      }

      // Create chat room
      const { data: chatRoom, error: chatError } = await supabase
        .from('chat_rooms')
        .insert({
          application_id: application.id,
          owner_id: listing.user_id,
          applicant_id: currentUser.id
        })
        .select()
        .single();

      if (chatError) {
        console.error('Error creating chat room:', chatError);
        throw new Error(chatError.message);
      }

      console.log('Application created:', application.id, 'Chat room:', chatRoom.id);

      return { success: true, applicationId: application.id, chatRoomId: chatRoom.id };
    } catch (error) {
      console.error('Error applying to property:', error);
      throw error;
    }
  };

  const getUserApplications = async (user?: any) => {
    try {
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('getUserApplications called without user parameter');
        return { success: false, applications: [] };
      }
      const currentUser = user;

      if (!currentUser) {
        throw new Error('User not authenticated');
      }

      const { data, error } = await supabase
        .from('applications')
        .select(`
          *,
          listing:listings(
            id,
            title,
            address,
            city,
            county,
            price,
            property_type,
            room_type,
            images
          )
        `)
        .eq('user_id', user.id)
        .order('applied_at', { ascending: false });

      if (error) throw error;

      return { success: true, applications: data };
    } catch (error) {
      console.error('Error fetching user applications:', error);
      throw error;
    }
  };

  const getListingApplications = async (listingId: string, user?: any) => {
    if (!listingId || typeof listingId !== 'string') {
      throw new Error('Valid listing ID is required');
    }

    try {
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('getListingApplications called without user parameter');
        throw new Error('User not authenticated');
      }
      const currentUser = user;

      // First check if user owns the listing
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .select('user_id')
        .eq('id', listingId)
        .single();

      if (listingError) throw listingError;

      if (listing.user_id !== currentUser.id) {
        throw new Error('Unauthorized: You can only view applications for your own listings');
      }

      const { data, error } = await supabase
        .from('applications')
        .select(`
          *,
          user:users(
            id,
            first_name,
            last_name,
            email,
            phone,
            bio,
            occupation
          )
        `)
        .eq('listing_id', listingId)
        .order('position', { ascending: true });

      if (error) throw error;

      return { success: true, applications: data };
    } catch (error) {
      console.error('Error fetching listing applications:', error);
      throw error;
    }
  };

  const updateApplicationStatus = async (applicationId: string, status: 'accepted' | 'rejected' | 'withdrawn', notes?: string, user?: any) => {
    if (!applicationId || typeof applicationId !== 'string') {
      throw new Error('Valid application ID is required');
    }

    if (!status || !['accepted', 'rejected', 'withdrawn'].includes(status)) {
      throw new Error('Valid status is required: accepted, rejected, or withdrawn');
    }

    try {
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('updateApplicationStatus called without user parameter');
        throw new Error('User not authenticated');
      }
      const currentUser = user;

      // Direct update instead of RPC
      const updateData: any = { status };
      if (notes) {
        updateData.landlord_notes = notes;
      }

      console.log('Updating application:', { applicationId, updateData, userId: currentUser.id });

      const { data, error } = await supabase
        .from('applications')
        .update(updateData)
        .eq('id', applicationId)
        .select()
        .single();

      console.log('Update result:', { data, error });

      if (error) {
        console.error('Update failed:', error);
        throw error;
      }

      return { success: true, updated: data };
    } catch (error) {
      console.error('Error updating application status:', error);
      throw error;
    }
  };

  const withdrawApplication = async (applicationId: string, user?: any) => {
    if (!applicationId || typeof applicationId !== 'string') {
      throw new Error('Valid application ID is required');
    }

    console.log('withdrawApplication called with:', { applicationId, userId: user?.id });
    
    try {
      const result = await updateApplicationStatus(applicationId, 'withdrawn', undefined, user);
      console.log('withdrawApplication result:', result);
      return result;
    } catch (error) {
      console.error('withdrawApplication error:', error);
      throw error;
    }
  };

  const checkUserApplication = async (listingId: string, user?: any) => {
    if (!listingId || typeof listingId !== 'string') {
      throw new Error('Valid listing ID is required');
    }

    try {
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('checkUserApplication called without user parameter');
        return { hasApplied: false, application: null };
      }
      const currentUser = user;

      const { data, error } = await supabase
        .from('applications')
        .select('*')
        .eq('listing_id', listingId)
        .eq('user_id', currentUser.id)
        .maybeSingle(); // Use maybeSingle() instead of single() to handle no rows gracefully

      if (error) {
        console.error('Error checking user application:', error);
        return { hasApplied: false, application: null };
      }

      // maybeSingle() returns null if no rows found, which is what we want
      return { hasApplied: !!data, application: data };
    } catch (error) {
      console.error('Error checking user application:', error);
      return { hasApplied: false, application: null };
    }
  };

  // Like/Unlike functions
  const toggleLikeListing = async (listingId: string, user?: any) => {
    if (!listingId || typeof listingId !== 'string') {
      throw new Error('Valid listing ID is required');
    }

    try {
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('toggleLikeListing called without user parameter');
        throw new Error('User not authenticated');
      }
      const currentUser = user;

      // Get current user's liked listings
      const { data: userData, error: userDataError } = await supabase
        .from('users')
        .select('liked_listings')
        .eq('id', currentUser.id)
        .single();

      if (userDataError) throw userDataError;

      const currentLikedListings = userData.liked_listings || [];
      const isCurrentlyLiked = currentLikedListings.includes(listingId as any);

      let newLikedListings: any[];
      if (isCurrentlyLiked) {
        // Remove from liked listings
        newLikedListings = currentLikedListings.filter(id => id !== listingId);
      } else {
        // Add to liked listings
        newLikedListings = [...currentLikedListings, listingId];
      }

      // Update user's liked listings
      const { error: updateError } = await supabase
        .from('users')
        .update({
          liked_listings: newLikedListings,
          updated_at: new Date().toISOString()
        })
        .eq('id', currentUser.id);

      if (updateError) throw updateError;

      return {
        success: true,
        isLiked: !isCurrentlyLiked,
        likedListings: newLikedListings
      };
    } catch (error) {
      console.error('Error toggling like listing:', error);
      throw error;
    }
  };

  const getUserLikedListings = async (user?: any) => {
    try {
      console.log('getUserLikedListings: Starting...');
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('getUserLikedListings called without user parameter');
        return { success: false, listings: [] };
      }
      const currentUser = user;

      if (!currentUser) {
        throw new Error('User not authenticated');
      }

      console.log('getUserLikedListings: User found:', currentUser.id);
      const { data: userData, error: userDataError } = await supabase
        .from('users')
        .select('liked_listings')
        .eq('id', user.id)
        .single();

      if (userDataError) {
        console.error('getUserLikedListings: Error fetching user data:', userDataError);
        throw userDataError;
      }

      console.log('getUserLikedListings: User data:', userData);
      const likedListingIds = userData.liked_listings || [];

      console.log('getUserLikedListings: Liked listing IDs:', likedListingIds);

      if (likedListingIds.length === 0) {
        console.log('getUserLikedListings: No liked listings found');
        return { success: true, listings: [] };
      }

      // Fetch the actual listing data for liked listings
      console.log('getUserLikedListings: About to query listings with IDs:', likedListingIds);

      // First, let's check if the listing exists at all (without the active filter)
      const { data: allListings, error: allListingsError } = await supabase
        .from('listings')
        .select('*')
        .in('id', likedListingIds);

      console.log('getUserLikedListings: All listings found (without active filter):', allListings);
      if (allListings && allListings.length > 0) {
        console.log('getUserLikedListings: First listing active status:', allListings[0].active);
        console.log('getUserLikedListings: First listing full data:', allListings[0]);
      }

      // Get all liked listings (both active and inactive) so users can see their favorites
      const { data: listings, error: listingsError } = await supabase
        .from('listings')
        .select('*')
        .in('id', likedListingIds)
        .order('created_at', { ascending: false });

      if (listingsError) {
        console.error('getUserLikedListings: Error fetching listings:', listingsError);
        throw listingsError;
      }

      console.log('getUserLikedListings: Fetched listings:', listings);
      console.log('getUserLikedListings: Number of listings found:', listings?.length || 0);
      console.log('getUserLikedListings: First listing:', listings?.[0]);
      return { success: true, listings: listings || [] };
    } catch (error) {
      console.error('Error fetching user liked listings:', error);
      throw error;
    }
  };

  const checkIfListingLiked = async (listingId: string, user?: any) => {
    if (!listingId || typeof listingId !== 'string') {
      throw new Error('Valid listing ID is required');
    }

    try {
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('checkIfListingLiked called without user parameter');
        return { success: false, isLiked: false };
      }
      const currentUser = user;

      const { data: userData, error: userDataError } = await supabase
        .from('users')
        .select('liked_listings')
        .eq('id', currentUser.id)
        .single();

      if (userDataError) throw userDataError;

      const likedListings = userData.liked_listings || [];
      const isLiked = likedListings.includes(listingId as any);

      return { success: true, isLiked };
    } catch (error) {
      console.error('Error checking if listing is liked:', error);
      throw error;
    }
  };

  // Simplified document sharing functions
  const submitApplicationWithDocuments = async (
    listingId: string,
    applicationData: { message: string },
    documentsToShare: Array<{ filename: string; documentType: string; customName: string; originalFilename?: string; mimeType?: string; size?: number }>,
    user?: any
  ) => {
    if (!listingId || typeof listingId !== 'string') {
      throw new Error('Valid listing ID is required');
    }

    if (!applicationData.message?.trim()) {
      throw new Error('Application message is required');
    }

    try {
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('submitApplicationWithDocuments called without user parameter');
        throw new Error('User not authenticated');
      }
      const currentUser = user;

      console.log('Submitting application with documents:', {
        listingId,
        userId: currentUser.id,
        documentsCount: documentsToShare.length
      });

      // Check if user already has an application for this listing
      const { data: existingApplication, error: checkError } = await supabase
        .from('applications')
        .select('id, status')
        .eq('listing_id', listingId)
        .eq('user_id', currentUser.id)
        .single();

      if (checkError && checkError.code !== 'PGRST116') { // PGRST116 = no rows found
        console.error('Error checking existing application:', checkError);
        throw new Error(`Failed to check existing application: ${checkError.message}`);
      }

      if (existingApplication) {
        if (existingApplication.status === 'pending') {
          throw new Error('You have already applied to this property and your application is pending.');
        }

        // If application exists but is not pending (withdrawn/rejected), update it
        const { data: updatedApplication, error: updateError } = await supabase
          .from('applications')
          .update({
            status: 'pending',
            notes: applicationData.message,
            applied_at: new Date().toISOString()
          })
          .eq('id', existingApplication.id)
          .select()
          .single();

        if (updateError) {
          console.error('Error updating application:', updateError);
          throw new Error(`Failed to update application: ${updateError.message}`);
        }

        // Now update with shared documents (workaround for schema cache issue)
        if (documentsToShare.length > 0) {
          const { error: docsError } = await supabase
            .from('applications')
            .update({ documents_shared: documentsToShare })
            .eq('id', updatedApplication.id);

          if (docsError) {
            console.warn('Could not add shared documents to application:', docsError);
            // Don't fail the whole application, just log the warning
          }
        }

        console.log('Application updated with shared documents:', updatedApplication.id);
        return {
          success: true,
          applicationId: updatedApplication.id,
          sharedDocumentsCount: documentsToShare.length,
          isUpdate: true
        };
      }

      // Get the next position for this listing
      const { data: maxPositionData, error: positionError } = await supabase
        .from('applications')
        .select('position')
        .eq('listing_id', listingId)
        .order('position', { ascending: false })
        .limit(1);

      if (positionError) {
        console.error('Error getting max position:', positionError);
        throw new Error(`Failed to get application position: ${positionError.message}`);
      }

      const nextPosition = (maxPositionData?.[0]?.position || 0) + 1;

      // Create the application with shared documents in one go
      const { data: newApplication, error: applicationError } = await supabase
        .from('applications')
        .insert({
          listing_id: listingId,
          user_id: currentUser.id,
          status: 'pending',
          position: nextPosition,
          notes: applicationData.message, // Use message as notes
          applied_at: new Date().toISOString()
        })
        .select()
        .single();

      if (applicationError) {
        console.error('Error creating application:', applicationError);
        throw new Error(`Failed to create application: ${applicationError.message}`);
      }

      // Now update with shared documents (workaround for schema cache issue)
      if (documentsToShare.length > 0) {
        const { error: docsError } = await supabase
          .from('applications')
          .update({ documents_shared: documentsToShare })
          .eq('id', newApplication.id);

        if (docsError) {
          console.warn('Could not add shared documents to application:', docsError);
          // Don't fail the whole application, just log the warning
        }
      }

      console.log('Application created with shared documents:', newApplication.id);

      return {
        success: true,
        applicationId: newApplication.id,
        sharedDocumentsCount: documentsToShare.length,
        isUpdate: false
      };

    } catch (error) {
      console.error('Error submitting application with documents:', error);
      throw error;
    }
  };

  const getApplicationSharedDocuments = async (applicationId: string, user?: any) => {
    if (!applicationId || typeof applicationId !== 'string') {
      throw new Error('Valid application ID is required');
    }

    try {
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('getApplicationSharedDocuments called without user parameter');
        return { success: false, documents: [] };
      }

      const { DocumentSharingService } = await import('@/utils/documentSharing');
      const sharedDocuments = await DocumentSharingService.getSharedDocuments(applicationId);

      return { success: true, documents: sharedDocuments };

    } catch (error) {
      console.error('Error fetching application shared documents:', error);
      throw error;
    }
  };

  return {
    passwordSignin,
    passwordSignup,
    passwordReset,
    passwordUpdate,
    resendEmailVerification,
    oauthSignin,
    signOut,
    createUserProfile,
    verifyOtp,
    checkProfileCompletion,
    checkUserExists,
    applyToProperty,
    getUserApplications,
    getListingApplications,
    updateApplicationStatus,
    withdrawApplication,
    checkUserApplication,
    toggleLikeListing,
    getUserLikedListings,
    checkIfListingLiked,
    submitApplicationWithDocuments,
    getApplicationSharedDocuments
  };
};

/**
 * REFERENCES FOR THIS FILE:
 * 
 * Documentation:
 * - Supabase Auth API: https://supabase.com/docs/reference/javascript/auth-signup
 * - Supabase Database API: https://supabase.com/docs/reference/javascript/select
 * - Supabase RLS: https://supabase.com/docs/guides/auth/row-level-security
 * - Supabase OAuth: https://supabase.com/docs/guides/auth/social-login
 * - Supabase OTP: https://supabase.com/docs/reference/javascript/auth-verifyotp
 * - Supabase RPC: https://supabase.com/docs/reference/javascript/rpc
 * 
 * AI Assistance:
 * - ChatGPT: Error handling patterns for Supabase operations
 * - ChatGPT: TypeScript typing for Supabase responses
 * - ChatGPT: Factory pattern for API client
 * - ChatGPT: Validation patterns for email, phone, password
 * - ChatGPT: Fallback patterns for user existence checking
 * 
 * Personal Implementation:
 * - Created centralized API wrapper for all Supabase operations
 * - Migrated from Next.js API routes to direct client calls (for Capacitor)
 * - Added comprehensive error handling with user-friendly messages
 * - Implemented validation for all inputs
 * - Created helper functions for common operations
 * - Designed factory pattern for testability
 * - Added specific error codes for UI handling (e.g., email_not_confirmed)
 * 
 * Critical Adaptation:
 * - This file replaces traditional API routes
 * - All operations use Row Level Security (RLS) for data protection
 * - Client-side operations enabled by Supabase's secure architecture
 * - Required for Next.js static export and Capacitor mobile app
 * 
 * Functions Organized By Category:
 * 1. Authentication: signup, signin, signout, OTP, password reset, OAuth
 * 2. User Profile: create, read, update, check completion
 * 3. Applications: create, read, update status, withdraw, check
 * 4. Listings: like/unlike, get liked, check if liked
 * 5. Documents: submit with application, get shared documents
 */
