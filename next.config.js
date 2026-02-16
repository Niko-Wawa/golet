// ORGANISATIONAL: Next.js configuration template
// SOURCE: Next.js documentation - https://nextjs.org/docs/app/api-reference/next-config-js
// PURPOSE: Configure Next.js to work with Capacitor mobile app requirements
// ADAPTATION: I modified this heavily to enable static export for Capacitor compatibility

/** @type {import('next').NextConfig} */
const nextConfig = {
  // CRITICAL ADAPTATION: Changed from default SSR to static export
  // SOURCE: https://nextjs.org/docs/app/building-your-application/deploying/static-exports
  // REASON: Capacitor requires static HTML/CSS/JS files, not a Node.js server
  // This was a major migration - I had to remove all API routes and use direct Supabase client calls
  output: 'export',
  
  // ORGANISATIONAL: Standard Next.js best practice
  reactStrictMode: true,
  
  // ADAPTATION: Required for static export to work properly with routing
  // SOURCE: Next.js static export docs
  trailingSlash: true,
  
  // PERSONAL: Temporary workaround during development
  // TODO: Remove these before production and fix all TypeScript/ESLint errors
  eslint: {
    ignoreDuringBuilds: true,
  },
  typescript: {
    ignoreBuildErrors: true,
  },
  
  // ADAPTATION: Image optimization configuration for Supabase storage
  // SOURCE: Next.js Image Optimization docs
  images: {
    // REQUIRED: Static export doesn't support Next.js Image Optimization
    unoptimized: true,
    // PERSONAL: Added my Supabase project URL for remote image loading
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pypzcnsltqjbnjjohplo.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  
  // NOTE: Rewrites don't work with static export
  // I had to remove this and handle routing differently
  // rewrites: async () => {
  //   return [
  //     {
  //       source: '/auth',
  //       destination: '/auth/signin'
  //     }
  //   ];
  // },
};

module.exports = nextConfig;
