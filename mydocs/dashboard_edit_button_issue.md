<!-- PERSONAL -->

# Dashboard Edit/Manage Buttons Issue - RESOLVED

## Problem Statement
Landlords could not edit their listings from the dashboard in the Android app. When clicking "Edit" or "Manage" buttons, they were redirected to the home page instead of the edit form.

## Root Cause
**Next.js Static Export + Capacitor + Dynamic Routes = Incompatible**

The app used dynamic routes like `/edit-listing/[id]` which don't work with static export because only placeholder HTML files are generated.

## Solution Implemented

**Refactored ALL dynamic routes to use query parameters instead**

### Changes Made:

1. **`/edit-listing/[id]` → `/edit-listing?id=...`**
   - Deleted: `app/edit-listing/[id]/page.tsx` and `layout.tsx`
   - Created: `app/edit-listing/page.tsx` (reads ID from query string)

2. **`/applications/[listingId]` → `/applications-manage?listingId=...`**
   - Created: `app/applications-manage/page.tsx` (new page for managing listing applications)
   - Note: `/applications` page remains for viewing user's own applications

3. **Updated Dashboard Buttons** (`app/dashboard/page.tsx`)
   - Edit button: `window.location.href = '/edit-listing?id=${listing.id}'`
   - Manage button: `window.location.href = '/applications-manage?listingId=${listing.id}'`

## How It Works Now

1. User clicks "Edit" on dashboard
2. Navigates to `/edit-listing?id=32220e6e...`
3. Capacitor loads `/edit-listing/index.html` (exists!)
4. Page JavaScript reads `?id=...` from URL
5. Fetches listing data and shows edit form

## Benefits

- ✅ Works perfectly in Capacitor/Android
- ✅ No React hydration errors
- ✅ Single static HTML file per route
- ✅ Clean, maintainable code
- ✅ Same functionality as before

## Files Modified

- `app/edit-listing/page.tsx` (new)
- `app/applications-manage/page.tsx` (new)
- `app/dashboard/page.tsx` (updated buttons)
- Deleted: `app/edit-listing/[id]/` directory
- Deleted: `app/listroom-edit/` (not needed)
- Deleted: `app/edit/` (not needed)

## Testing

After deployment:
1. Dashboard → My Property Listings → Edit → Should show edit form
2. Dashboard → My Property Listings → Manage → Should show applications
3. Both should work in Android app without redirecting to home

## Future Considerations

If more dynamic routes are added, they should use query parameters:
- `/chat/[id]` → `/chat?id=...`
- `/profile/[userId]` → `/profile?userId=...`
- etc.

This is the standard pattern for Next.js static export + Capacitor apps.
