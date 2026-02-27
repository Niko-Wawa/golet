# Update Navbar to Use New NotificationBell

## Good News!
You already have NotificationBell in your Navbar! Just need to update it to use the new improved version.

## Changes Needed in `components/landing/Navbar.tsx`:

### 1. Update the Import (Line 60-61)

**Change from:**
```tsx
import NotificationBell from '@/components/NotificationBell';
import ChatNotificationBell from '@/components/ChatNotificationBell';
```

**Change to:**
```tsx
import NotificationBell from '@/components/notifications/NotificationBell';
import ChatNotificationBell from '@/components/ChatNotificationBell';
```

### 2. Update Desktop Notification (Around Line 268)

**Change from:**
```tsx
<div className="flex items-center gap-2">
  <NotificationBell />
  <ChatNotificationBell />
```

**Change to:**
```tsx
<div className="flex items-center gap-2">
  <NotificationBell userId={user.id} />
  <ChatNotificationBell />
```

### 3. Update Mobile Notification (Around Line 215)

**Change from:**
```tsx
<div className="flex justify-center gap-2 mb-2">
  <NotificationBell />
  <ChatNotificationBell />
```

**Change to:**
```tsx
<div className="flex justify-center gap-2 mb-2">
  {user && <NotificationBell userId={user.id} />}
  <ChatNotificationBell />
```

## That's It!

The new NotificationBell component has:
- ✅ Real-time updates via Supabase Realtime
- ✅ Better UI with dropdown
- ✅ Click to navigate to relevant pages
- ✅ Delete notifications
- ✅ Unread count badge
- ✅ Time ago formatting

## Test It

1. Save the changes
2. Refresh your app
3. Click the bell icon
4. You should see a nice dropdown with notifications!

The notifications will automatically appear when:
- Someone applies to your listing (landlord)
- Your application status changes (tenant)
- You receive a new message
