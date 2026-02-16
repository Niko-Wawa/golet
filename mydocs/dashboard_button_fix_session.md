<!-- PERSONAL -->

# Dashboard Button Navigation Fix Session

## Problem
On the Android app, when landlords go to Dashboard → My Property Listings and click the "Edit", "Manage", or "Refresh Status" buttons, they were being redirected to the home page instead of the intended destinations.

## Root Cause
The issue was with how Next.js static export handles dynamic routes in Capacitor/Android:

1. **Static Export Limitation**: Next.js `output: 'export'` only generates static HTML files for pre-defined routes
2. **Dynamic Routes**: Routes like `/edit-listing/[id]` only generate `/edit-listing/placeholder/index.html`
3. **Missing Files**: When clicking Edit with a real listing ID (e.g., `/edit-listing/32220e6e-de38-4346-a912-ac5bc3b176e5`), the file doesn't exist
4. **Capacitor Behavior**: The Android WebView can't find the file and shows the 404/not-found page

### Logcat Evidence
```
Edit button clicked for listing: 32220e6e-de38-4346-a912-ac5bc3b176e5
Navigating to: /edit-listing/32220e6e-de38-4346-a912-ac5bc3b176e5
Unable to open asset URL: https://localhost/edit-listing/32220e6e-de38-4346-a912-ac5bc3b176e5/index.txt
```

## Solution
Changed the navigation approach to use query parameters instead of dynamic route segments:

### Before (Broken)
```typescript
onClick={() => router.push(`/edit-listing/${listing.id}`)}
// Tries to load: /edit-listing/32220e6e.../index.html (doesn't exist)
```

### After (Fixed)
```typescript
onClick={() => {
  window.location.href = `/edit-listing/placeholder/?id=${listing.id}`;
}}
// Loads: /edit-listing/placeholder/index.html (exists!)
// Then reads ID from query string
```

## Files Modified

### 1. `app/dashboard/page.tsx`
- Changed Edit button to navigate to `/edit-listing/placeholder/?id=${listing.id}`
- Changed Manage button to navigate to `/applications/placeholder/?listingId=${listing.id}`
- Added console logging for debugging
- Used `window.location.href` instead of `router.push()` for better Capacitor compatibility

### 2. `app/edit-listing/[id]/page.tsx`
- Added logic to read ID from query string when param is 'placeholder'
- Added extensive console logging to track page load and data fetching
- Improved loading state to show the listing ID being loaded
- Changed 404 redirect to dashboard redirect (better UX)

### 3. `app/applications/[listingId]/page.tsx`
- Added logic to read listingId from query string when param is 'placeholder'
- Added console logging for debugging
- Improved loading state display
- Changed 404 redirect to dashboard redirect

### 4. `components/PaymentStatusCard.tsx`
- Fixed Refresh Status button to only call `onStatusUpdate()` callback
- Removed automatic `window.location.reload()` that was causing navigation issues
- Only reloads if no callback is provided

### 5. `app/not-found.tsx` (New File)
- Created custom 404 handler for dynamic routes
- Detects valid dynamic route patterns and handles them client-side
- Provides better UX than default 404 page

### 6. `capacitor.config.ts`
- Added server configuration for Android WebView
- Set `androidScheme: 'https'` for proper URL handling

### 7. `public/404.html` (New File)
- Created fallback 404 page that redirects to index.html
- Helps with SPA routing in Capacitor

## Technical Details

### Why Query Parameters Work
1. `/edit-listing/placeholder/index.html` is a real file that exists in the static export
2. Query parameters (`?id=123`) don't affect file lookup - the same HTML file is served
3. JavaScript reads the query parameter and fetches the correct listing data
4. This approach works perfectly with Capacitor's asset loading

### Alternative Approaches Considered
1. **Java WebViewClient**: Intercept requests and serve placeholder HTML - too complex, Java compilation errors
2. **Hash-based routing**: Use `#/edit-listing/id` - would require major refactoring
3. **Pre-generate all IDs**: Not practical, listings are dynamic
4. **Custom 404 handling**: Tried but React hydration errors occurred

## Testing
After deploying the fix:
1. Build the app: `pnpm build`
2. Copy to Android: `cp -r out/* android/app/src/main/assets/public/`
3. Build APK: `cd android && ./gradlew assembleDebug`
4. Install: `adb -s emulator-5554 install -r app/build/outputs/apk/debug/app-debug.apk`

## Expected Behavior
- Edit button → Opens edit form with listing data pre-filled
- Manage button → Opens applications management page for that listing
- Refresh Status button → Refreshes payment status without navigation

## References
- Next.js Static Export: https://nextjs.org/docs/app/building-your-application/deploying/static-exports
- Capacitor Android: https://capacitorjs.com/docs/android
- React Error #418: Hydration mismatch error
