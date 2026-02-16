/**
 * HERO COMPONENT - LANDING PAGE MAIN SECTION
 * 
 * PURPOSE: Main hero section with search and call-to-action
 * 
 * SOURCES:
 * - shadcn/ui components: https://ui.shadcn.com/
 * - Next.js navigation: https://nextjs.org/docs/app/api-reference/functions/use-router
 * 
 * PERSONAL IMPLEMENTATION:
 * - I designed this as the main landing page hero with search functionality
 * - Integrated natural language search parsing
 * - Added authentication check for posting rooms
 * - Created responsive design for mobile and desktop
 * 
 * FEATURES:
 * - Natural language search (e.g., "2 bedroom in Dublin under 1500")
 * - Post room button with auth check
 * - Profile completion verification
 * - Responsive layout
 * 
 * AI ASSISTANCE:
 * - ChatGPT helped with natural language parsing logic
 * - Got guidance on URL parameter building
 */

'use client';

// EXTERNAL: shadcn/ui components
import { Button } from '@/components/ui/button';
import { Input } from "@/components/ui/input"

// EXTERNAL: Supabase types
import { User } from '@supabase/supabase-js';

// ORGANISATIONAL: Next.js and React
import { useRouter } from 'next/navigation';
import { useState } from 'react';

// PERSONAL: My Supabase utilities
import { createClient } from '@/utils/supabase/client';
import { createApiClient } from '@/utils/supabase/api';

// PERSONAL: My AI search logic
import { parseNaturalLanguageQuery } from '@/components/search/AISearchLogic';

export const Hero = ({ user }: { user: User | null }) => {
  const router = useRouter();
  const [isCheckingProfile, setIsCheckingProfile] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const handlePostRoom = async () => {
    if (!user) {
      router.push('/auth');
      return;
    }

    setIsCheckingProfile(true);

    try {
      // For now, just navigate to listroom since API is disabled
      router.push('/listroom');
    } catch (error) {
      console.error('Error checking profile completion:', error);
      router.push('/listroom');
    } finally {
      setIsCheckingProfile(false);
    }
  };

  const handleSearch = () => {
    if (searchQuery.trim()) {
      // Parse the natural language query into filters
      const filters = parseNaturalLanguageQuery(searchQuery);

      // Build the search URL with query parameters
      const params = new URLSearchParams();
      params.set('q', searchQuery);

      // Add filter parameters
      if (filters.county) params.set('county', filters.county);
      if (filters.propertyType) params.set('propertyType', filters.propertyType);
      if (filters.roomType) params.set('roomType', filters.roomType);
      if (filters.minPrice) params.set('minPrice', filters.minPrice.toString());
      if (filters.maxPrice) params.set('maxPrice', filters.maxPrice.toString());
      if (filters.pets) params.set('pets', 'true');
      if (filters.ensuite) params.set('ensuite', 'true');
      if (filters.verifiedOnly) params.set('verifiedOnly', 'true');

      // Navigate to search page with parameters
      const searchUrl = `/search?${params.toString()}`;
      router.push(searchUrl);
    } else {
      // If no search query, just go to search page
      router.push('/search');
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch();
    }
  };

  return (
    <section
      className="
        container grid lg:grid-cols-2 place-items-center py-20 md:py-32 gap-10
        lg:bg-[url('/Hero-bg.png')] lg:bg-contain lg:bg-no-repeat lg:bg-center
      "
    >
      <div className="flex flex-col items-center text-center space-y-6 lg:items-start lg:text-start">
        <main className="text-5xl md:text-6xl font-bold">
          <h1 className="inline">
            The Only {' '}
          <span className="bg-gradient-to-b from-primary/60 to-primary text-transparent bg-clip-text">
              Safe
            </span>{' '}
          </h1>
          <h2 className="inline">
          way to rent in Ireland!
            </h2>
        </main>

        <p className="text-xl text-muted-foreground md:w-10/12 mx-auto lg:mx-0">
        We can't fix the housing crisis, but we can make renting safer. Ireland's first rental platform with Scam and Deposit protection, in-app messaging, tenant profiles, and a fair queueing system.
        </p>

        <div className="flex flex-col w-full max-w-lg gap-2 md:flex-row md:items-center md:justify-start">
          {/* Search bar */}
          <div className="w-full">
            <Input
              type="text"
              placeholder="room, address, etc."
              className="w-full"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyPress={handleKeyPress}
            />
          </div>
          {/* Buttons row */}
          <div className="flex flex-row w-full gap-2 justify-center md:w-auto md:justify-start">
            <Button
              type="button"
              variant="outline"
              className="w-full md:w-auto"
              onClick={handleSearch}
            >
              Search
            </Button>
            <Button
              variant="default"
              className="w-full md:w-auto"
              onClick={handlePostRoom}
              disabled={isCheckingProfile}
            >
              {isCheckingProfile ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  Checking...
                </>
              ) : (
                'Post a Room'
              )}
            </Button>
          </div>
        </div>
      </div>

      {/* Hero cards sections */}
      {/* <div className="z-10">
        <HeroCards />
      </div> */}

      {/* Shadow effect */}
      <div className="shadow"></div>
    </section>
  );
};
