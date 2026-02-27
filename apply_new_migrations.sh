#!/bin/bash

# Apply only the NEW migrations (Feb 19, 2025)
# These are the feature enhancements we just created

echo "Applying new migrations to remote Supabase..."
echo ""

# Get database password
echo "Enter your Supabase database password:"
echo "(Find it in: Dashboard → Settings → Database → Connection String)"
read -s DB_PASSWORD

# Database connection string
DB_URL="postgresql://postgres.zlmrccfksqidgqomtrma:${DB_PASSWORD}@aws-0-us-east-1.pooler.supabase.com:6543/postgres"

# Apply each new migration
echo ""
echo "Applying: 20250219000001_enhance_messaging_system.sql"
psql "$DB_URL" -f supabase/migrations/20250219000001_enhance_messaging_system.sql

echo ""
echo "Applying: 20250219000002_push_notifications.sql"
psql "$DB_URL" -f supabase/migrations/20250219000002_push_notifications.sql

echo ""
echo "Applying: 20250219000003_id_verification.sql"
psql "$DB_URL" -f supabase/migrations/20250219000003_id_verification.sql

echo ""
echo "Applying: 20250219000004_enhanced_payments.sql"
psql "$DB_URL" -f supabase/migrations/20250219000004_enhanced_payments.sql

echo ""
echo "Applying: 20250219000005_application_notifications_trigger.sql"
psql "$DB_URL" -f supabase/migrations/20250219000005_application_notifications_trigger.sql

echo ""
echo "✅ All new migrations applied successfully!"
