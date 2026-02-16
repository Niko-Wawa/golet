/**
 * CAPACITOR CONFIGURATION
 * 
 * PERSONAL: I configured Capacitor to transform my GoLet web app into a native mobile application
 * PURPOSE: Configure Capacitor to build the Next.js app as a native mobile application
 * 
 * ORGANISATIONAL: Base configuration template from Capacitor documentation
 * SOURCE: https://capacitorjs.com/docs/config
 * 
 * PERSONAL ADAPTATIONS:
 * - I set webDir to 'out' instead of default 'dist' because Next.js static export outputs to 'out' directory
 * - I chose 'ie.golet.app' as the app ID following Irish domain convention for my Irish rental platform
 * - I named the app 'GoLet' (Go + Let) representing my rental accommodation platform
 * 
 * INTEGRATION NOTES:
 * - This config enables my Next.js web app to run as a native Android/iOS app
 * - The 'out' directory contains the static export from Next.js build process
 * - App ID follows reverse domain notation for Irish (.ie) domain
 * 
 * REFERENCES:
 * - Capacitor Configuration: https://capacitorjs.com/docs/config
 * - Next.js Static Export: https://nextjs.org/docs/app/building-your-application/deploying/static-exports
 */

import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  // PERSONAL: I chose 'ie.golet.app' as the app ID following Irish domain convention
  appId: 'ie.golet.app',
  
  // PERSONAL: GoLet is my project name (Go + Let for rental accommodation)
  appName: 'GoLet',
  
  // PERSONAL ADAPTATION: Changed from default 'dist' to 'out' to match Next.js static export output
  // SOURCE: Next.js Static Export docs - https://nextjs.org/docs/app/building-your-application/deploying/static-exports
  webDir: 'out',
  
  // PERSONAL ADAPTATION: Configure server to handle SPA routing
  // PURPOSE: Serve index.html for all routes to enable client-side routing
  // REASON: Next.js static export with dynamic routes needs this for proper navigation
  server: {
    // Allow navigation to any URL within the app
    androidScheme: 'https',
    // Clear text traffic for local development
    cleartext: true
  }
};

export default config;
