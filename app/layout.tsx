/**
 * ROOT LAYOUT - APPLICATION WRAPPER
 * 
 * PURPOSE: Root layout for the entire Next.js application
 * 
 * SOURCES:
 * - Next.js App Router Layout: https://nextjs.org/docs/app/building-your-application/routing/pages-and-layouts
 * - Next.js Metadata: https://nextjs.org/docs/app/building-your-application/optimizing/metadata
 * 
 * PERSONAL IMPLEMENTATION:
 * - I configured this as the main wrapper for my entire app
 * - Set up all global providers (Auth, Theme, Analytics)
 * - Configured SEO metadata for Irish rental market
 * - Integrated PostHog analytics for user tracking
 * - Added global components (Navbar, Footer, Chat, Notifications)
 * 
 * EXTERNAL SERVICES:
 * - PostHog: Analytics and user tracking
 * - Service Worker: PWA functionality for mobile
 * 
 * PROVIDERS:
 * - AuthProvider: User authentication state
 * - ThemeProvider: Dark/light mode
 * - PHProvider: PostHog analytics
 */

// ORGANISATIONAL: Next.js and React imports
import { Metadata } from 'next';
import { PropsWithChildren } from 'react';

// PERSONAL: My utility functions and styles
import { getURL } from '@/utils/helpers';
import '@/styles/main.css';

// PERSONAL: My provider components
import { PHProvider } from './providers';
import { ThemeProvider } from '@/components/landing/theme-provider';
import { AuthProvider } from '@/components/providers/AuthProvider';

// EXTERNAL: shadcn/ui components
import { Toaster } from '@/components/ui/toaster';

// PERSONAL: My layout components
import PostHogPageViewWrapper from '@/components/misc/PostHogPageViewWrapper';
import { Navbar } from '@/components/landing/Navbar';
import { Footer } from '@/components/landing/Footer';
import { ScrollToTop } from '@/components/landing/ScrollToTop';
import MobileChatInterface from '@/components/MobileChatInterface';
import ServiceWorkerRegistration from '@/components/ServiceWorkerRegistration';
import NotificationsWrapper from '@/components/NotificationsWrapper';

// PERSONAL: SEO metadata configuration
// PURPOSE: Optimize for Irish rental market search results
const meta = {
  title: "GoLet.ie | Ireland's First Scam-Free Rental Platform",
  description: "Ireland's first rental platform with Scam and Deposit protection, in-app messaging, tenant profiles, ID verification, and a fair queueing system.",
  cardImage: '/og_cozy_studio.png',
  robots: 'follow, index',
  favicon: '/golet-app.png',
  url: getURL()
};

// PERSONAL: Generate SEO metadata for the application
// SOURCE: Next.js Metadata API - https://nextjs.org/docs/app/api-reference/functions/generate-metadata
// ADAPTATION: I configured this for Irish rental market SEO
export async function generateMetadata(): Promise<Metadata> {
  return {
    title: meta.title,
    description: meta.description,
    referrer: 'origin-when-cross-origin',
    // EXTERNAL: Template keywords (should update to rental-specific)
    keywords: ['Vercel', 'Supabase', 'Next.js', 'Stripe', 'Subscription'],
    authors: [{ name: 'Vercel', url: 'https://vercel.com/' }],
    creator: 'Vercel',
    publisher: 'Vercel',
    robots: meta.robots,
    // PERSONAL: My app icons
    icons: [
      { rel: 'icon', url: '/golet-app.png', type: 'image/png' },
      { rel: 'apple-touch-icon', url: '/golet-app.png' },
    ],
    metadataBase: new URL(meta.url),
    // PERSONAL: Open Graph tags for social media sharing
    openGraph: {
      url: meta.url,
      title: meta.title,
      description: meta.description,
      images: [meta.cardImage],
      type: 'website',
      siteName: meta.title
    },
    // PERSONAL: Twitter card configuration
    twitter: {
      card: 'summary_large_image',
      site: '@Vercel',
      creator: '@Vercel',
      title: meta.title,
      description: meta.description,
      images: [meta.cardImage]
    }
  };
}

// PERSONAL: Root layout component
// PURPOSE: Wrap entire app with providers and global components
// ADAPTATION: I organized providers in specific order for proper context flow
export default function RootLayout({ children }: PropsWithChildren) {
  return (
    <html lang="en">
      <body>
        {/* EXTERNAL: Theme provider for dark/light mode */}
        <ThemeProvider>
          {/* EXTERNAL: PostHog analytics provider */}
          <PHProvider>
            {/* PERSONAL: My auth provider (must wrap all auth-dependent components) */}
            <AuthProvider>
              {/* EXTERNAL: PostHog page view tracking */}
              <PostHogPageViewWrapper />
              
              {/* PERSONAL: Global navigation */}
              <Navbar />
              
              {/* PERSONAL: Main content area */}
              <main
                id="skip"
                className="min-h-[calc(100dvh-4rem)] md:min-h[calc(100dvh-5rem)]"
              >
                {children}
              </main>
              
              {/* PERSONAL: Global footer */}
              <Footer />
              
              {/* PERSONAL: Scroll to top button */}
              <ScrollToTop />
              
              {/* PERSONAL: Mobile chat interface */}
              <MobileChatInterface />
              
              {/* PERSONAL: Notifications system */}
              <NotificationsWrapper />
              
              {/* EXTERNAL: Toast notifications from shadcn/ui */}
              <Toaster />
              
              {/* PERSONAL: PWA service worker registration */}
              <ServiceWorkerRegistration />
            </AuthProvider>
          </PHProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

/**
 * REFERENCES:
 * - Next.js App Router: https://nextjs.org/docs/app
 * - Next.js Metadata: https://nextjs.org/docs/app/building-your-application/optimizing/metadata
 * - PostHog Analytics: https://posthog.com/docs
 * - shadcn/ui: https://ui.shadcn.com/
 * 
 * Personal Implementation:
 * - Configured provider hierarchy for proper context flow
 * - Set up global components (Navbar, Footer, Chat, Notifications)
 * - Integrated analytics and PWA functionality
 * - Configured SEO metadata for Irish market
 */
