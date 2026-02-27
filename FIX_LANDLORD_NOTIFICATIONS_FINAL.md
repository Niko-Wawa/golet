# Fix Landlord Notifications - FINAL SOLUTION

## Root Cause
The API route `/api/applications` doesn't work in Capacitor apps with `output: export` because static exports don't support API routes. The frontend was calling the API route, but it was never executing, so the database INSERT never happened, and the trigger never fired.

## Solution
Change `applyToProperty` in `utils/supabase/api.ts` to insert directly into the database instead of calling the API route.

## Steps to Fix

### 1. Open `utils/supabase/api.ts`

### 2. Find the `applyToProperty` function (around line 604)

### 3. Replace the entire function with this:

```typescript
  const applyToProperty = async (listingId: string, notes?: string, user?: any) => {
    if (!listingId || typeof listingId !== 'string') {
      throw new Error('Valid listing ID is required');
    }

    try {
      // User must be provided - no fallback auth calls
      if (!user) {
        console.warn('applyToProperty called without user parameter');
        throw new Error('User not authenticated');
      }
      const currentUser = user;

      console.log('Applying to property:', { listingId, userId: currentUser.id, notes });

      // Check if application already exists
      const { data: existing } = await supabase
        .from('applications')
        .select('id')
        .eq('listing_id', listingId)
        .eq('user_id', currentUser.id)
        .single();

      if (existing) {
        throw new Error('You have already applied to this listing');
      }

      // Get listing owner
      const { data: listing, error: listingError } = await supabase
        .from('listings')
        .select('user_id')
        .eq('id', listingId)
        .single();

      if (listingError || !listing) {
        throw new Error('Listing not found');
      }

      // Get current max position for this listing
      const { data: maxPos } = await supabase
        .from('applications')
        .select('position')
        .eq('listing_id', listingId)
        .order('position', { ascending: false })
        .limit(1)
        .single();

      const position = (maxPos?.position || 0) + 1;

      // Create application - this will trigger the notification
      const { data: application, error: appError } = await supabase
        .from('applications')
        .insert({
          listing_id: listingId,
          user_id: currentUser.id,
          position,
          notes: notes,
          shared_documents: []
        })
        .select()
        .single();

      if (appError) {
        console.error('Error creating application:', appError);
        throw new Error(appError.message);
      }

      // Create chat room
      const { data: chatRoom, error: chatError } = await supabase
        .from('chat_rooms')
        .insert({
          application_id: application.id,
          owner_id: listing.user_id,
          applicant_id: currentUser.id
        })
        .select()
        .single();

      if (chatError) {
        console.error('Error creating chat room:', chatError);
        throw new Error(chatError.message);
      }

      console.log('Application created:', application.id, 'Chat room:', chatRoom.id);

      return { success: true, applicationId: application.id, chatRoomId: chatRoom.id };
    } catch (error) {
      console.error('Error applying to property:', error);
      throw error;
    }
  };
```

### 4. Save the file

### 5. Rebuild and deploy

```bash
pnpm build
npx cap sync android
cd android && ./gradlew assembleDebug
adb -s emulator-5554 install -r app/build/outputs/apk/debug/app-debug.apk && adb -s emulator-5556 install -r app/build/outputs/apk/debug/app-debug.apk
```

## Why This Works

1. The client-side Supabase client CAN trigger database triggers
2. By inserting directly from the client, the INSERT happens in the database
3. The `on_new_application` trigger fires automatically
4. The landlord receives the notification in real-time

## What Changed

**Before:** 
- Frontend → API route `/api/applications` (doesn't work in static export) → Never executes

**After:**
- Frontend → Direct Supabase insert → Trigger fires → Notification created

## Testing

After deploying:
1. Tenant applies to a property
2. Landlord should immediately see notification: "New Application Received! 📋"
3. Both users should see each other in `/chats`
4. Both can message each other

The trigger is already installed and working (we tested it manually). We just needed to make the INSERT actually happen!
