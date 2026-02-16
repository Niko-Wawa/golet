/**
 * CUSTOM 404 PAGE - CLIENT-SIDE ROUTING HANDLER
 * 
 * PERSONAL IMPLEMENTATION:
 * I created this to handle dynamic routes in Capacitor/Android
 * 
 * PURPOSE: 
 * When navigating to dynamic routes like /edit-listing/[id] in the Android app,
 * the static HTML file doesn't exist, so this page handles the routing client-side
 * 
 * REASON:
 * Next.js static export only generates placeholder routes, but I need real IDs to work
 */

'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';

export default function NotFound() {
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    // For dynamic routes in Capacitor, we need to handle them client-side
    // Check if this is a dynamic route that should be handled
    const dynamicRoutes = [
      /^\/edit-listing\/[^/]+$/,
      /^\/applications\/[^/]+$/,
      /^\/chat\/[^/]+$/,
      /^\/auth\/[^/]+$/
    ];

    const isDynamicRoute = dynamicRoutes.some(pattern => pattern.test(pathname));

    if (isDynamicRoute) {
      // The route is valid, just reload to let the client-side router handle it
      console.log('Dynamic route detected, handling client-side:', pathname);
      // Force a client-side navigation
      router.push(pathname);
    } else {
      // Actually a 404, redirect to home after a delay
      console.log('True 404, redirecting to home');
      setTimeout(() => {
        router.push('/');
      }, 2000);
    }
  }, [pathname, router]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20">
      <div className="text-center">
        <h1 className="text-4xl font-bold mb-4">Loading...</h1>
        <p className="text-gray-600">Please wait while we navigate to your page</p>
      </div>
    </div>
  );
}
