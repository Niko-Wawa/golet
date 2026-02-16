/**
 * LANDING PAGE - MAIN ENTRY POINT
 * 
 * PURPOSE: Root page of the application (/)
 * 
 * SOURCES:
 * - Next.js App Router: https://nextjs.org/docs/app/building-your-application/routing/pages-and-layouts
 * 
 * PERSONAL IMPLEMENTATION:
 * - I created this as a simple wrapper that passes auth state to the home page
 * - Uses my custom AuthProvider for user authentication state
 * - Delegates rendering to HomePageWrapper component
 * 
 * DESIGN DECISION:
 * - Kept this file minimal - just auth state management
 * - Actual UI is in HomePageWrapper for better organization
 * - Client component to access auth context
 */

'use client';

// PERSONAL: My custom auth provider hook
import { useAuth } from '@/components/providers/AuthProvider';
// PERSONAL: My home page wrapper component
import { HomePageWrapper } from '@/components/HomePageWrapper';

// PERSONAL: Main landing page component
// PURPOSE: Entry point that provides auth state to home page
export default function LandingPage() {
  // PERSONAL: Get current user from auth context
  const { user } = useAuth();
  
  // PERSONAL: Render home page with user state
  return <HomePageWrapper user={user} />;
}

/**
 * REFERENCES:
 * - Next.js App Router: https://nextjs.org/docs/app
 * - React Client Components: https://react.dev/reference/react/use-client
 */