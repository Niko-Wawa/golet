# Fix Application Issues

## Problems Identified

1. **Landlord not receiving notifications when tenant applies**
   - The database trigger exists but may not be applied to remote database
   
2. **Tenant can't see landlord in chats after applying**
   - Missing API route `/api/applications` that creates the application and chat room

## Fixes Applied

### 1. Created Missing API Route ✅
**File:** `app/api/applications/route.ts`

This route:
- Authenticates the user
- Creates the application using `createApplication` from `enhanced-applications.ts`
- Creates the chat room automatically
- Returns success with application and chat room IDs

### 2. Database Trigger Check Required

The trigger `on_new_application` should automatically notify landlords when a tenant applies.

**To verify and fix:**

1. Open Supabase Dashboard → SQL Editor
2. Run this query to check if triggers exist:
```sql
SELECT tgname, tgrelid::regclass as table_name 
FROM pg_trigger 
WHERE tgname IN ('on_new_application', 'on_application_status_change');
```

3. If the triggers don't exist, run the entire content of:
   `supabase/migrations/20250219000005_application_notifications_trigger.sql`

## How It Should Work Now

1. **Tenant applies to property:**
   - Frontend calls `api.applyToProperty(listingId, notes, user)`
   - API route `/api/applications` is called
   - `createApplication` function creates:
     - Application record in `applications` table
     - Chat room record in `chat_rooms` table with `owner_id` (landlord) and `applicant_id` (tenant)
   - Database trigger `on_new_application` fires and creates notification for landlord

2. **Landlord receives notification:**
   - Notification appears in NotificationBell
   - Notification type: 'application'
   - Title: "New Application Received! 📋"
   - Message: "[Tenant Name] has applied for [Property Name]"

3. **Both can see chat:**
   - Tenant goes to `/chats` → sees landlord in chat list
   - Landlord goes to `/chats` → sees tenant in chat list
   - Both can message each other via `/chat?id=[chatRoomId]`

## Testing Steps

1. **Rebuild and deploy:**
```bash
pnpm build
npx cap sync android
cd android && ./gradlew assembleDebug
adb -s emulator-5554 install -r app/build/outputs/apk/debug/app-debug.apk && adb -s emulator-5556 install -r app/build/outputs/apk/debug/app-debug.apk
```

2. **Test application flow:**
   - Tenant user applies to a property
   - Check landlord notifications (should see new application notification)
   - Tenant goes to `/chats` → should see landlord
   - Landlord goes to `/chats` → should see tenant
   - Both should be able to message each other

3. **If landlord still doesn't get notifications:**
   - Run the SQL query in Supabase Dashboard to check triggers
   - If missing, apply the migration file content

## Files Modified

- ✅ `app/api/applications/route.ts` (created)
- ✅ `FIX_APPLICATION_ISSUES.md` (this file)
- ✅ `check_and_fix_notifications.sql` (helper script)
