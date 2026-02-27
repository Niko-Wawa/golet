# Capacitor Migration Documentation

## Overview
This document outlines all changes made to prepare the GoLet Next.js application for Capacitor mobile deployment with static export.

---

## Changes Made for Static Export

### 1. Next.js Configuration Updates

**File: `next.config.js`**

Changes:
- Added `output: 'export'` for static site generation
- Added `trailingSlash: true` for proper routing
- Merged duplicate `images` configuration
- Set `images.unoptimized: true` (required for static export)
- Commented out `rewrites` (not supported in static export)

```javascript
const nextConfig = {
  output: 'export',
  reactStrictMode: true,
  trailingSlash: true,
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'pypzcnsltqjbnjjohplo.supabase.co',
        port: '',
        pathname: '/storage/v1/object/public/**',
      },
    ],
  },
  // Rewrites don't work with static export
};
```

### 2. API Routes Removal

**Action: Deleted entire `app/api` directory**

Reason: API routes require a server and cannot be statically exported.

**Affected routes removed:**
- `/api/applications/*`
- `/api/auth_callback`
- `/api/chat/*`
- `/api/debug-*`
- `/api/delete-account`
- `/api/didit/*`
- `/api/documents/*`
- `/api/images/*`
- `/api/listings/*`
- `/api/loops-signup`
- `/api/notifications/*`
- `/api/payments/*`
- `/api/resend-verification`
- `/api/reset_password`
- `/api/stripe/*`
- `/api/test-*`

**Impact:** All backend logic must now be handled:
1. Client-side via Supabase client SDK
2. Via Supabase Edge Functions
3. Via Supabase Database Functions (RPC)

### 3. Middleware Disabled

**File: `middleware.ts` → `middleware.ts.disabled`**

Reason: Middleware requires server-side execution and doesn't work with static export.

**Previous functionality:**
- Session management via Supabase
- Auth checks for protected routes
- Cookie handling

**Replacement:** Auth checks now handled client-side in individual page components using `useEffect` hooks.

### 4. Server Components Converted to Client Components

All pages converted from async server components to client components with `'use client'` directive.

#### Pages Converted:

**`app/page.tsx`** (Landing Page)
- Removed `getCachedUser()` server call
- Now passes `null` for user, letting client-side AuthProvider handle auth state

**`app/home/page.tsx`** (Home/Search)
- Removed server-side Supabase client
- Removed server-side listings fetch
- All data fetching now client-side

**`app/search/page.tsx`** (Search Page)
- Removed server-side user check
- Added Suspense boundary for `useSearchParams`

**`app/listroom/page.tsx`** (List a Room)
- Converted to client component with `useEffect` for auth check
- Added loading state
- Client-side redirect if not authenticated

**`app/auth/update_password/page.tsx`** (Update Password)
- Converted to client component
- Added `useEffect` for auth check
- Added Suspense boundary for form component

**`app/auth/[id]/page.tsx`** (Auth Pages)
- Converted to client component
- Added client-side auth state validation
- Added Suspense boundary for `EnhancedAuthForm`

**`app/applications/[listingId]/page.tsx`** (Application Management)
- Converted to client component
- Added `useEffect` for data fetching and auth
- Client-side ownership verification

**`app/edit-listing/[id]/page.tsx`** (Edit Listing)
- Converted to client component
- Added `useEffect` for data fetching and auth
- Client-side ownership verification

**`app/chat/[applicationId]/page.tsx`** (Chat)
- Converted to client component
- Added `useEffect` for data fetching and auth
- Client-side access verification

### 5. Root Layout Updates

**File: `app/layout.tsx`**

Changes:
- Removed `createClient` import from `@/utils/supabase/server`
- Changed from `async function` to regular function
- Removed server-side operations

### 6. Dynamic Routes Configuration

Created layout files with `generateStaticParams` for all dynamic routes:

**Files Created:**
- `app/auth/[id]/layout.tsx` - Generates static params for all AuthState values
- `app/applications/[listingId]/layout.tsx` - Placeholder param for client-side routing
- `app/edit-listing/[id]/layout.tsx` - Placeholder param for client-side routing
- `app/chat/[applicationId]/layout.tsx` - Placeholder param for client-side routing

**Example:**
```typescript
export async function generateStaticParams() {
  return [{ id: 'placeholder' }];
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
```

### 7. Suspense Boundaries Added

Added Suspense boundaries for components using `useSearchParams()`:

**Files Updated:**
- `app/search/page.tsx` - Wrapped `SearchPageWrapper`
- `app/auth/[id]/page.tsx` - Wrapped `EnhancedAuthForm`
- `components/misc/PostHogPageViewWrapper.tsx` - Wrapped `PostHogPageView`

**Example:**
```typescript
<Suspense fallback={<div>Loading...</div>}>
  <ComponentUsingSearchParams />
</Suspense>
```

### 8. Build Script Update

**File: `package.json`**

Changed:
```json
"static": "next build --no-lint && next export"
```

To:
```json
"static": "next build --no-lint"
```

Reason: `next export` is deprecated when using `output: 'export'` in config.

---

## Architecture Changes Summary

### Before (Server-Side)
- Server components with async/await
- API routes for backend logic
- Middleware for auth/session management
- Server-side data fetching
- Cookie-based session management

### After (Client-Side/Static)
- Client components with useEffect hooks
- Direct Supabase client calls
- Client-side auth checks
- Client-side data fetching
- Token-based auth via Supabase client

---

## Next Steps: Capacitor Integration

### 1. Install Capacitor

```bash
npm install @capacitor/core @capacitor/cli
npx cap init
```

Configuration:
- App name: GoLet
- App ID: ie.golet.app (or your chosen bundle ID)
- Web directory: `out`

### 2. Add Android Platform

```bash
npm install @capacitor/android
npx cap add android
```

### 3. Build and Sync

```bash
pnpm run static
npx cap sync android
```

### 4. Open in Android Studio

```bash
npx cap open android
```

### 5. Required Capacitor Plugins

Install these plugins for full functionality:

```bash
# Core functionality
npm install @capacitor/app
npm install @capacitor/browser
npm install @capacitor/network
npm install @capacitor/storage

# Optional but recommended
npm install @capacitor/camera
npm install @capacitor/filesystem
npm install @capacitor/geolocation
npm install @capacitor/push-notifications
npm install @capacitor/share
```

### 6. Configure Android Permissions

**File: `android/app/src/main/AndroidManifest.xml`**

Add required permissions:
```xml
<uses-permission android:name="android.permission.INTERNET" />
<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
```

### 7. Update Capacitor Config

**File: `capacitor.config.ts`**

```typescript
import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'ie.golet.app',
  appName: 'GoLet',
  webDir: 'out',
  server: {
    androidScheme: 'https',
    cleartext: true // Only for development
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: "#4F46E5",
      showSpinner: false
    }
  }
};

export default config;
```

---

## Testing Strategy

### Phase 1: Local Testing with Dummy Data

1. **Create Test Environment Variables**
   
   Create `.env.local.test`:
   ```
   NEXT_PUBLIC_SUPABASE_URL=https://dummy.supabase.co
   NEXT_PUBLIC_SUPABASE_ANON_KEY=dummy_key_for_testing
   NEXT_PUBLIC_SITE_URL=http://localhost:3000
   ```

2. **Mock Supabase Client**
   
   Create `utils/supabase/mock.ts`:
   ```typescript
   export const createMockClient = () => ({
     auth: {
       getUser: async () => ({ 
         data: { user: { id: 'test-user', email: 'test@example.com' } },
         error: null 
       }),
       signIn: async () => ({ data: {}, error: null }),
       signOut: async () => ({ error: null })
     },
     from: (table: string) => ({
       select: () => ({
         eq: () => ({
           single: async () => ({ 
             data: { /* mock data */ }, 
             error: null 
           })
         })
       })
     })
   });
   ```

3. **Test Scenarios**
   - User authentication flow
   - Listing browsing
   - Search functionality
   - Application submission
   - Chat interface
   - Profile management
   - Image uploads
   - Payment flow (mock)

### Phase 2: Android Emulator Testing

1. **Build and Deploy**
   ```bash
   pnpm run static
   npx cap sync android
   npx cap run android
   ```

2. **Test Device Features**
   - Camera access
   - File system access
   - Network connectivity
   - Push notifications
   - Deep linking
   - App lifecycle (background/foreground)

3. **Performance Testing**
   - App startup time
   - Page navigation speed
   - Image loading
   - Memory usage
   - Battery consumption

### Phase 3: Production Supabase Connection

1. **Update Environment Variables**
   
   Add to Capacitor config or use environment plugin:
   ```typescript
   // capacitor.config.ts
   server: {
     url: 'https://your-production-url.com',
     cleartext: false
   }
   ```

2. **Configure Supabase for Mobile**
   
   Update Supabase project settings:
   - Add Android package name to allowed redirect URLs
   - Configure deep linking: `ie.golet.app://`
   - Update CORS settings if needed
   - Enable RLS policies for mobile clients

3. **Test Real Data Flow**
   - User registration/login
   - Real listing data
   - Actual image uploads to Supabase Storage
   - Real-time chat functionality
   - Payment processing with Stripe
   - Push notifications

### Phase 4: Beta Testing

1. **Internal Testing**
   - Test on multiple Android devices
   - Different Android versions (API 21+)
   - Various screen sizes

2. **External Beta**
   - Google Play Console internal testing track
   - Collect feedback
   - Monitor crash reports
   - Performance metrics

---

## Known Limitations & Workarounds

### 1. No Server-Side Rendering
**Limitation:** All pages are static, no dynamic server rendering.

**Workaround:** 
- Use client-side data fetching with loading states
- Implement skeleton screens for better UX
- Cache data locally using Capacitor Storage

### 2. No API Routes
**Limitation:** Cannot use Next.js API routes.

**Workaround:**
- Use Supabase Edge Functions for serverless functions
- Use Supabase Database Functions (RPC) for complex queries
- Direct Supabase client calls for CRUD operations

### 3. No Middleware
**Limitation:** Cannot use Next.js middleware for auth checks.

**Workaround:**
- Implement auth guards in each protected page component
- Use React Context (AuthProvider) for global auth state
- Client-side redirects based on auth status

### 4. Dynamic Routes Limitations
**Limitation:** Must pre-generate all dynamic routes or use placeholders.

**Workaround:**
- Use placeholder params with client-side routing
- All route parameters handled client-side
- Use URL params for dynamic content

### 5. Image Optimization
**Limitation:** Next.js Image optimization doesn't work with static export.

**Workaround:**
- Set `images.unoptimized: true`
- Use Supabase Image Transformation API
- Optimize images before upload

### 6. Rewrites/Redirects
**Limitation:** Server-side rewrites don't work.

**Workaround:**
- Use client-side routing
- Handle redirects in components with `useRouter`
- Use Capacitor deep linking for app-specific URLs

---

## File Structure Changes

### Deleted:
```
app/api/                          # All API routes removed
middleware.ts                     # Renamed to .disabled
```

### Modified:
```
next.config.js                    # Static export config
package.json                      # Updated build script
app/layout.tsx                    # Removed async, server imports
app/page.tsx                      # Client component
app/home/page.tsx                 # Client component
app/search/page.tsx               # Client component + Suspense
app/listroom/page.tsx             # Client component
app/auth/[id]/page.tsx            # Client component + Suspense
app/auth/update_password/page.tsx # Client component
app/applications/[listingId]/page.tsx  # Client component
app/edit-listing/[id]/page.tsx    # Client component
app/chat/[applicationId]/page.tsx # Client component
components/misc/PostHogPageViewWrapper.tsx  # Added Suspense
```

### Created:
```
app/auth/[id]/layout.tsx
app/applications/[listingId]/layout.tsx
app/edit-listing/[id]/layout.tsx
app/chat/[applicationId]/layout.tsx
docs/CAPACITOR_MIGRATION.md       # This file
```

---

## Environment Variables for Mobile

Create a `.env.production` for mobile builds:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=your_production_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_production_key

# App
NEXT_PUBLIC_SITE_URL=https://golet.ie

# Stripe (if using)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_key

# PostHog (if using)
NEXT_PUBLIC_POSTHOG_KEY=your_posthog_key
NEXT_PUBLIC_POSTHOG_HOST=https://app.posthog.com

# Didit (if using)
NEXT_PUBLIC_DIDIT_CLIENT_ID=your_didit_client_id
```

---

## Deployment Checklist

- [ ] Run `pnpm run static` successfully
- [ ] Verify `out/` directory contains all static files
- [ ] Test all routes in browser from `out/` directory
- [ ] Install Capacitor and required plugins
- [ ] Configure Android project
- [ ] Add necessary permissions to AndroidManifest.xml
- [ ] Test on Android emulator
- [ ] Test on physical Android device
- [ ] Configure Supabase for mobile (redirect URLs, deep links)
- [ ] Test authentication flow
- [ ] Test all major features
- [ ] Set up error tracking (Sentry, etc.)
- [ ] Set up analytics
- [ ] Create app icons and splash screens
- [ ] Configure app signing for release
- [ ] Test release build
- [ ] Submit to Google Play Console

---

## Troubleshooting

### Build Errors

**Error: "Page cannot use both 'use client' and export function 'generateStaticParams()'"**
- Solution: Move `generateStaticParams` to a layout.tsx file in the same directory

**Error: "useSearchParams() should be wrapped in a suspense boundary"**
- Solution: Wrap the component using `useSearchParams` in a `<Suspense>` boundary

**Error: "Route with dynamic = 'error' couldn't be rendered statically because it used cookies"**
- Solution: Convert the page to a client component and remove server-side cookie usage

### Runtime Errors

**Error: "Failed to fetch" or CORS errors**
- Check Supabase CORS settings
- Verify API URLs are correct
- Check network connectivity

**Error: "Auth session missing"**
- Verify Supabase client is initialized correctly
- Check redirect URLs in Supabase dashboard
- Ensure deep linking is configured

---

## Additional Resources

- [Next.js Static Export Documentation](https://nextjs.org/docs/app/building-your-application/deploying/static-exports)
- [Capacitor Documentation](https://capacitorjs.com/docs)
- [Supabase Client Library](https://supabase.com/docs/reference/javascript/introduction)
- [Capacitor Android Documentation](https://capacitorjs.com/docs/android)

---

## Notes

- All authentication is now handled client-side via Supabase Auth
- Real-time features (chat, notifications) work via Supabase Realtime
- File uploads go directly to Supabase Storage from client
- Payment processing should use Stripe mobile SDK or web checkout
- Consider implementing offline support using Capacitor Storage
- Monitor app size - static export can be large with all assets

---

**Last Updated:** 2025-01-12
**Branch:** types-capacitor
**Status:** Ready for Capacitor integration
