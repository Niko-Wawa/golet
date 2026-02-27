-- Debug why the trigger isn't firing

-- 1. Check if trigger exists and is enabled
SELECT 
  t.tgname as trigger_name,
  t.tgrelid::regclass as table_name,
  t.tgenabled as enabled,
  t.tgtype,
  p.proname as function_name,
  pg_get_triggerdef(t.oid) as trigger_definition
FROM pg_trigger t
JOIN pg_proc p ON t.tgfoid = p.oid
WHERE t.tgname = 'on_new_application';

-- 2. Check if there are any other triggers on applications table
SELECT 
  tgname,
  tgenabled,
  pg_get_triggerdef(oid) as definition
FROM pg_trigger
WHERE tgrelid = 'applications'::regclass
ORDER BY tgname;

-- 3. Check RLS policies on applications table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'applications';

-- 4. Check if the function has proper permissions
SELECT 
  proname,
  proowner::regrole as owner,
  prosecdef as security_definer,
  proacl as access_privileges
FROM pg_proc
WHERE proname = 'notify_new_application';

-- 5. Try to manually execute the function to see if it works
DO $$
DECLARE
  test_record RECORD;
BEGIN
  -- Get a recent application
  SELECT * INTO test_record
  FROM applications
  ORDER BY created_at DESC
  LIMIT 1;
  
  -- Try to execute the trigger function manually
  PERFORM notify_new_application();
  
  RAISE NOTICE 'Manual execution completed';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Error: %', SQLERRM;
END $$;
