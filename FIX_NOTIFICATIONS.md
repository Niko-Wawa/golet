# Fix Notification Issues

## Issue 1: Missing `navigation_target` Column

Run this in Supabase Dashboard → SQL Editor:

```sql
ALTER TABLE notifications ADD COLUMN IF NOT EXISTS navigation_target TEXT;
```

## Issue 2: Notification Bell Icon & Dropdown Position

The NotificationBell component file seems to be missing. You're using the old one from `components/NotificationBell.tsx`.

Update your Navbar to use the old notification bell (which works):

In `components/landing/Navbar.tsx`, change line 60 back to:

```tsx
import NotificationBell from '@/components/NotificationBell';
```

And update the usage (lines 268 and 215) back to:

```tsx
<NotificationBell />
```

## Quick Fix Commands:

```bash
cd ~/golet

# 1. Fix the database
# Go to: https://supabase.com/dashboard/project/zlmrccfksqidgqomtrma/sql/new
# Run: ALTER TABLE notifications ADD COLUMN IF NOT EXISTS navigation_target TEXT;

# 2. Revert to old notification bell
sed -i "s|import NotificationBell from '@/components/notifications/NotificationBell';|import NotificationBell from '@/components/NotificationBell';|g" components/landing/Navbar.tsx

sed -i 's|<NotificationBell userId={user.id} />|<NotificationBell />|g' components/landing/Navbar.tsx

sed -i 's|{user && <NotificationBell userId={user.id} />}|<NotificationBell />|g' components/landing/Navbar.tsx

# 3. Rebuild and deploy
pnpm build
npx cap sync android
cd android && ./gradlew assembleDebug
adb -s emulator-5554 install -r app/build/outputs/apk/debug/app-debug.apk && adb -s emulator-5556 install -r app/build/outputs/apk/debug/app-debug.apk
```

## Or Manual Fix:

1. **Fix Database:**
   - Go to Supabase Dashboard
   - SQL Editor
   - Run: `ALTER TABLE notifications ADD COLUMN IF NOT EXISTS navigation_target TEXT;`

2. **Fix Navbar:**
   - Open `components/landing/Navbar.tsx`
   - Line 60: Change import back to `'@/components/NotificationBell'`
   - Line 268: Change to `<NotificationBell />`
   - Line 215: Change to `<NotificationBell />`

3. **Rebuild:**
   ```bash
   pnpm build
   npx cap sync android
   cd android && ./gradlew assembleDebug
   adb -s emulator-5554 install -r app/build/outputs/apk/debug/app-debug.apk && adb -s emulator-5556 install -r app/build/outputs/apk/debug/app-debug.apk
   ```
