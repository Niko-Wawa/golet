# Quick Fix: Docker Permission Denied

## The Problem
Your user doesn't have permission to access Docker socket.

## Quick Solution

### Option 1: Add Your User to Docker Group (Recommended)

```bash
# Add your user to docker group
sudo usermod -aG docker $USER

# Apply the changes (logout/login or run this)
newgrp docker

# Test it works
docker ps
```

### Option 2: Use sudo (Quick but not ideal)

```bash
# Run with sudo
sudo docker ps

# Run Supabase with sudo
sudo supabase db reset
```

### Option 3: Skip Docker - Use Supabase Dashboard Instead

**This is the EASIEST option!**

1. Go to https://supabase.com/dashboard
2. Select your Golet project
3. Click **SQL Editor** in left sidebar
4. Run each migration file:

#### Migration 1: Enhanced Messaging
- Open `supabase/migrations/20250219000001_enhance_messaging_system.sql`
- Copy all content
- Paste in SQL Editor
- Click "Run"

#### Migration 2: Push Notifications
- Open `supabase/migrations/20250219000002_push_notifications.sql`
- Copy all content
- Paste in SQL Editor
- Click "Run"

#### Migration 3: ID Verification
- Open `supabase/migrations/20250219000003_id_verification.sql`
- Copy all content
- Paste in SQL Editor
- Click "Run"

#### Migration 4: Enhanced Payments
- Open `supabase/migrations/20250219000004_enhanced_payments.sql`
- Copy all content
- Paste in SQL Editor
- Click "Run"

#### Migration 5: Notification Triggers
- Open `supabase/migrations/20250219000005_application_notifications_trigger.sql`
- Copy all content
- Paste in SQL Editor
- Click "Run"

Done! No Docker needed.

## My Recommendation

**Use Option 3** (Supabase Dashboard) because:
- ✅ No Docker issues
- ✅ Works immediately
- ✅ Applies to your production database
- ✅ No permission problems
- ✅ Can test right away

You can fix Docker permissions later if you want local development.

## After Applying Migrations

### Create Storage Bucket

In Supabase Dashboard:
1. Go to **Storage** in left sidebar
2. Click **New bucket**
3. Name: `documents`
4. Public: **OFF** (private)
5. Click **Create bucket**

### Deploy Edge Functions (Optional for now)

You can deploy these later when needed:
```bash
supabase functions deploy send-notification
supabase functions deploy application-status-webhook
supabase functions deploy didit-webhook
```

### Test Your App

1. Start your Next.js app: `npm run dev`
2. Create two test accounts
3. Apply to a listing
4. Go to `/chats`
5. Send messages - they should work in real-time!

## Summary

**Do this now:**
1. ✅ Apply migrations via Supabase Dashboard (SQL Editor)
2. ✅ Create storage bucket
3. ✅ Test messaging in your app

**Fix Docker later** (if you want local development):
```bash
sudo usermod -aG docker $USER
newgrp docker
```
