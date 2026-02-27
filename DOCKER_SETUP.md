# Docker Setup for Supabase Local Development

## Problem
You're on WSL (Windows Subsystem for Linux) and Docker isn't running.

## Solution

### Step 1: Install/Start Docker Desktop on Windows

1. **Download Docker Desktop** (if not installed):
   - Go to https://www.docker.com/products/docker-desktop
   - Download for Windows
   - Install it

2. **Start Docker Desktop**:
   - Open Docker Desktop from Windows Start menu
   - Wait for it to fully start (whale icon should be steady in system tray)

3. **Enable WSL 2 Integration**:
   - Open Docker Desktop
   - Go to Settings → Resources → WSL Integration
   - Enable integration with your Ubuntu distro
   - Click "Apply & Restart"

### Step 2: Verify Docker is Working in WSL

```bash
# Check Docker is accessible from WSL
docker --version

# Check Docker daemon is running
docker ps

# Should show empty list or running containers (not an error)
```

### Step 3: Start Supabase Local Development

```bash
# Start Supabase services
supabase start

# This will start:
# - PostgreSQL database
# - PostgREST API
# - GoTrue auth server
# - Realtime server
# - Storage server
# - Edge Functions runtime
```

### Step 4: Apply Migrations

```bash
# Reset database and apply all migrations
supabase db reset

# Or apply migrations incrementally
supabase migration up
```

## Alternative: Use Remote Supabase (No Docker Needed)

If you don't want to run Docker locally, work directly with your remote Supabase project:

### Option A: Push Migrations to Remote

```bash
# Link to your remote project
supabase link --project-ref your-project-ref

# Push all migrations
supabase db push
```

### Option B: Apply via Dashboard

1. Go to https://supabase.com/dashboard
2. Select your project
3. Go to **SQL Editor**
4. Copy each migration file and run:

**Migration 1: Enhanced Messaging**
```sql
-- Copy content from: supabase/migrations/20250219000001_enhance_messaging_system.sql
-- Paste and run in SQL Editor
```

**Migration 2: Push Notifications**
```sql
-- Copy content from: supabase/migrations/20250219000002_push_notifications.sql
-- Paste and run in SQL Editor
```

**Migration 3: ID Verification**
```sql
-- Copy content from: supabase/migrations/20250219000003_id_verification.sql
-- Paste and run in SQL Editor
```

**Migration 4: Enhanced Payments**
```sql
-- Copy content from: supabase/migrations/20250219000004_enhanced_payments.sql
-- Paste and run in SQL Editor
```

**Migration 5: Notification Triggers**
```sql
-- Copy content from: supabase/migrations/20250219000005_application_notifications_trigger.sql
-- Paste and run in SQL Editor
```

### Option C: Create Migration Script

```bash
# Create a script to apply all migrations
cat > apply_migrations.sh << 'EOF'
#!/bin/bash

echo "Applying migrations to remote Supabase..."

# Get your Supabase project details
PROJECT_URL="https://your-project.supabase.co"
SERVICE_KEY="your-service-role-key"

# Apply each migration
for file in supabase/migrations/*.sql; do
  echo "Applying: $file"
  psql "$DATABASE_URL" -f "$file"
done

echo "Migrations applied!"
EOF

chmod +x apply_migrations.sh
./apply_migrations.sh
```

## Troubleshooting

### Docker Desktop Not Starting
- Restart Windows
- Check Windows Subsystem for Linux is enabled
- Update Docker Desktop to latest version

### "Cannot connect to Docker daemon"
```bash
# Check if Docker service is running
sudo service docker status

# Start Docker service (if needed)
sudo service docker start

# Or restart Docker Desktop from Windows
```

### WSL Integration Not Working
1. Open Docker Desktop
2. Settings → Resources → WSL Integration
3. Toggle off and on your Ubuntu distro
4. Apply & Restart

### Supabase CLI Issues
```bash
# Update Supabase CLI
npm install -g supabase

# Or using scoop (Windows)
scoop update supabase
```

## Recommended Workflow

### For Development (Local):
1. ✅ Use Docker Desktop + Supabase local
2. ✅ Fast iteration and testing
3. ✅ No API rate limits
4. ✅ Free database resets

### For Production/Testing:
1. ✅ Push to remote Supabase
2. ✅ Test with real data
3. ✅ Share with team/testers

## Quick Commands Reference

```bash
# Start local Supabase
supabase start

# Stop local Supabase
supabase stop

# Reset database (apply all migrations)
supabase db reset

# Apply new migrations only
supabase migration up

# Create new migration
supabase migration new migration_name

# Push to remote
supabase db push

# Pull from remote
supabase db pull

# Check status
supabase status
```

## What to Do Right Now

### If you want local development:
1. Start Docker Desktop on Windows
2. Wait for it to fully start
3. Run `supabase start` in WSL
4. Run `supabase db reset`

### If you want to skip local:
1. Go to Supabase Dashboard
2. SQL Editor
3. Copy/paste each migration file
4. Run them in order

Both approaches work fine! Local is better for development, remote is simpler if Docker is giving you trouble.
