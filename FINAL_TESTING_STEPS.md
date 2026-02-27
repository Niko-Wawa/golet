# Final Testing Steps - Chat Rooms

## Status
✅ Database: Chat rooms exist
✅ RLS Policy: Correct SELECT policy
❌ App: Not showing chat rooms (likely caching issue)

## Steps to Fix

### 1. Clean Rebuild
```bash
cd ~/golet

# Clear all caches
rm -rf .next
rm -rf out
rm -rf android/app/build

# Rebuild from scratch
pnpm build

# Sync with Capacitor
npx cap sync android

# Build APK
cd android && ./gradlew clean assembleDebug

# Install on both emulators
adb -s emulator-5554 install -r app/build/outputs/apk/debug/app-debug.apk
adb -s emulator-5556 install -r app/build/outputs/apk/debug/app-debug.apk
```

### 2. Clear App Data on Android
On each emulator:
1. Settings → Apps → Golet
2. Storage → Clear Data
3. Force Stop

### 3. Test
1. Open the app
2. Log in as tenant user
3. Go to menu → Conversations
4. Should see chat rooms

### 4. If Still Not Working - Check Logs

Run this while using the app:
```bash
adb -s emulator-5554 logcat | grep -E "supabase|chat|error|Error"
```

Look for errors like:
- "permission denied"
- "RLS policy"
- "chat_rooms"

### 5. Manual Database Test

Run this in Supabase Dashboard with your actual user ID:
```sql
-- Replace with your tenant user ID
SELECT 
  cr.id,
  cr.owner_id,
  cr.applicant_id,
  a.listing_id,
  l.property_name
FROM chat_rooms cr
JOIN applications a ON a.id = cr.application_id
JOIN listings l ON l.id = a.listing_id
WHERE cr.owner_id = 'YOUR_USER_ID_HERE' 
   OR cr.applicant_id = 'YOUR_USER_ID_HERE';
```

This should return chat rooms. If it does, the issue is in the app.

### 6. Alternative - Test in Browser First

Before testing on Android, test in browser:
```bash
cd ~/golet
pnpm dev
```

Then open http://localhost:3000/chats in browser and check if chat rooms appear there.

## What We Fixed
1. ✅ Landlord notifications (trigger with SECURITY DEFINER)
2. ✅ Chat rooms created for existing applications
3. ✅ RLS policies for chat_rooms
4. ⏳ App needs to see the chat rooms (caching issue)

## Expected Result
After clean rebuild and clearing app data:
- Tenant sees landlord in chat list
- Landlord sees tenant in chat list
- Both can click and message each other
