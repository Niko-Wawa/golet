// CRITICAL FILE: Supabase client setup for browser-side operations
// SOURCE: Supabase JavaScript Client docs - https://supabase.com/docs/reference/javascript/introduction
// SOURCE: Supabase SSR guide - https://supabase.com/docs/guides/auth/server-side/creating-a-client
// PURPOSE: Create a Supabase client that works in the browser (client components)
// ADAPTATION: I added error handling and build-time safety checks

import { createBrowserClient } from '@supabase/ssr';
import { Database } from '@/types_db';

// EXTERNAL: Function pattern from Supabase SSR documentation
// ADAPTATION: I added graceful handling for missing environment variables during build
// Define a function to create a Supabase client for client-side operations
// Handles missing environment variables gracefully during build time
export const createClient = () => {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  
  // PERSONAL: I added this build-time safety check
  // PROBLEM: Next.js static export was failing when env vars weren't available during build
  // SOLUTION: Return a placeholder client that allows build to succeed
  // During build time or if env vars are missing, return a client with placeholder values
  // This prevents build failures while still allowing runtime to fail gracefully
  if (!supabaseUrl || !supabaseAnonKey) {
    console.warn('Supabase environment variables not configured - using placeholder client');
    // Create a client with placeholder values that won't actually work
    // but will allow the build to succeed
    return createBrowserClient<Database>(
      'https://placeholder.supabase.co',
      'placeholder-anon-key'
    );
  }
  
  // EXTERNAL: Standard Supabase browser client creation from documentation
  const client = createBrowserClient<Database>(
    // Pass Supabase URL and anonymous key from the environment to the client
    supabaseUrl,
    supabaseAnonKey
  );

  return client;
};

// PERSONAL: I created this utility function for safer user session handling
// AI SOURCE: ChatGPT helped me understand refresh token error patterns
// PURPOSE: Get current user without throwing errors on expired sessions
// Utility function to safely get user session with error handling
export const getSafeUser = async () => {
  const supabase = createClient();
  try {
    const { data: { user }, error } = await supabase.auth.getUser();
    if (error) {
      // PERSONAL: I added specific handling for common auth errors
      // Handle refresh token errors gracefully
      if (error.code === 'refresh_token_not_found' || 
          error.message?.includes('Invalid Refresh Token')) {
        console.log('No valid session found');
        return { user: null, error: null };
      } else {
        console.error('Authentication error:', error);
        return { user: null, error };
      }
    }
    return { user, error: null };
  } catch (error: any) {
    console.error('Unexpected error getting user:', error);
    return { user: null, error };
  }
};
