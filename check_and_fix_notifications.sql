-- Check if the trigger exists
SELECT tgname, tgrelid::regclass as table_name 
FROM pg_trigger 
WHERE tgname IN ('on_new_application', 'on_application_status_change');

-- If the triggers don't exist, run the migration
-- Copy and paste the content from: supabase/migrations/20250219000005_application_notifications_trigger.sql
