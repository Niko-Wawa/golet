# Debug Chat Rooms Issue

## Problem
Chat rooms exist in database but app shows "0 conversations"

## Quick Test in Supabase Dashboard

Run this query with your actual user ID:

```sql
-- Get your user ID first
SELECT id, email, full_name FROM users WHERE email = 'YOUR_EMAIL_HERE';

-- Then check chat rooms for that user
SELECT 
  cr.id,
  cr.owner_id,
  cr.applicant_id,
  cr.created_at,
  a.listing_id,
  l.property_name,
  owner.full_name as owner_name,
  applicant.full_name as applicant_name
FROM chat_rooms cr
JOIN applications a ON a.id = cr.application_id
JOIN listings l ON l.id = a.listing_id
JOIN users owner ON owner.id = cr.owner_id
JOIN users applicant ON applicant.id = cr.applicant_id
WHERE cr.owner_id = 'YOUR_USER_ID' OR cr.applicant_id = 'YOUR_USER_ID';
```

If this returns results, the database is fine.

## Most Likely Issue

The `/chats` route might not exist in the built app. Check if you're actually navigating to `/chats` or somewhere else.

## Alternative: Use the direct URL

In the app, try navigating directly to:
- `/chats` (conversations list)
- `/chat?id=CHAT_ROOM_ID` (specific chat)

## Check Navigation

Look at your menu/navigation code. Where does the "Conversations" button navigate to?

It should go to `/chats` not `/conversations` or something else.

## If Still Not Working

The issue might be that the page isn't in the build. Check:

```bash
ls out/chats/
```

Should show `index.html`. If not, the page wasn't built.
