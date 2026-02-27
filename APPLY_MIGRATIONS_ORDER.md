# Apply Migrations in Correct Order

## The Problem
Your remote Supabase database is missing the base tables. You need to apply ALL migrations in chronological order.

## Solution: Apply via Supabase Dashboard

Go to: https://supabase.com/dashboard → Your Project → SQL Editor

### Apply These Migrations in Order:

Copy the content of each file and run in SQL Editor:

#### 1. Base Schema (if not already applied)
```
20240717231009_init.sql
20250101000000_fix_users_rls.sql
20250120000000_create_delete_auth_user_function.sql
20250120000003_add_storage_cleanup_trigger.sql
20250120000004_create_applications_table.sql
20250120000005_update_application_functions.sql
20250120000006_fix_application_constraint.sql
20250121000000_add_views_tracking.sql
20250121000001_fix_application_function.sql
20250121000002_fix_function_return.sql
20250121000003_fix_rls_policies.sql
20250121000004_disable_rls_temp.sql
20250121000005_fix_application_rls.sql
20250121000006_ensure_function_permissions.sql
20250121000007_fix_insert_statement.sql
20250121000008_fix_position_conflict.sql
20250121000009_simplify_function.sql
20250121000010_fix_position_conflicts.sql
20250121000015_debug_function.sql
20250122000000_add_payment_tracking.sql
20250122000001_fix_storage_function_ambiguous_column.sql
```

#### 2. Chat System (IMPORTANT - Creates chat_rooms table)
```
20250123000000_create_chat_system.sql
20250124000002_clean_chat_system.sql
```

#### 3. Notifications
```
20250125000000_create_notifications_table.sql
20250125000001_add_notification_triggers.sql
20250125000002_add_notification_navigation.sql
20250125000003_update_notification_triggers.sql
```

#### 4. Application Fixes
```
20250126000000_allow_multiple_applications.sql
20250126000001_fix_position_conflicts.sql
20250126000002_simple_application_fix.sql
20250126000003_remove_position_constraint.sql
```

#### 5. NEW Features (Apply these last)
```
20250219000001_enhance_messaging_system.sql
20250219000002_push_notifications.sql
20250219000003_id_verification.sql
20250219000004_enhanced_payments.sql
20250219000005_application_notifications_trigger.sql
```

#### 6. Remote Schema Updates
```
20250708193917_remote_schema.sql
20250713182039_remote_schema.sql
20250713192033_remote_schema.sql
20250713192600_fix_amenities_column.sql
20250717175416_remote_schema.sql
20250719174730_remote_schema.sql
20250720000000_fix_listings_public_access.sql
20250720190405_remote_schema.sql
20250721000100_enable_realtime_chat.sql
20260205000000_add_missing_listing_columns.sql
20260206000000_enable_realtime_applications.sql
```

## EASIER Option: Use Supabase CLI with Remote

Instead of copying each file manually, you can push all migrations at once:

### Option A: Link and Push (Recommended)

```bash
# Link to your remote project
supabase link --project-ref your-project-ref

# Push all migrations to remote
supabase db push
```

This will apply ALL migrations in the correct order automatically!

### Option B: Get Database URL and Use psql

```bash
# Get your database URL from Supabase Dashboard
# Settings → Database → Connection String (Direct)

# Apply all migrations
for file in supabase/migrations/*.sql; do
  echo "Applying: $file"
  psql "your-database-url" -f "$file"
done
```

## What I Recommend

### Best Option: Use `supabase db push`

```bash
# 1. Make sure you're linked to your project
supabase link --project-ref your-project-ref

# 2. Push all migrations
supabase db push

# This will:
# - Check which migrations are already applied
# - Apply only the missing ones
# - In the correct order
# - Show you what's happening
```

### If that doesn't work: Manual Dashboard

Apply these 5 key migrations manually via SQL Editor:

1. `20250124000002_clean_chat_system.sql` (creates chat_rooms)
2. `20250219000001_enhance_messaging_system.sql` (enhances messaging)
3. `20250219000002_push_notifications.sql` (push notifications)
4. `20250219000003_id_verification.sql` (ID verification)
5. `20250219000004_enhanced_payments.sql` (payments)
6. `20250219000005_application_notifications_trigger.sql` (triggers)

## Check What's Already Applied

In Supabase Dashboard SQL Editor, run:

```sql
SELECT * FROM supabase_migrations.schema_migrations 
ORDER BY version;
```

This shows which migrations are already applied. Only apply the ones that are missing!

## Summary

**Easiest way:**
```bash
supabase link --project-ref your-project-ref
supabase db push
```

**If that fails:**
Manually apply via SQL Editor in this order:
1. Chat system migrations (creates tables)
2. New feature migrations (enhances tables)
