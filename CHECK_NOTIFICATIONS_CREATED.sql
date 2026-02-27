-- Check if notifications were created for the landlord
-- Run each query separately

-- 1. First, check the structure of notifications table
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'notifications'
ORDER BY ordinal_position;

-- 2. Get the most recent applications
SELECT 
  a.id as application_id,
  a.listing_id,
  a.user_id as tenant_id,
  a.created_at,
  l.property_name,
  l.user_id as landlord_id,
  tenant.full_name as tenant_name,
  landlord.full_name as landlord_name
FROM applications a
JOIN listings l ON l.id = a.listing_id
JOIN users tenant ON tenant.id = a.user_id
JOIN users landlord ON landlord.id = l.user_id
ORDER BY a.created_at DESC
LIMIT 5;

-- 3. Check ALL notifications (without filtering by read status)
SELECT 
  n.id,
  n.user_id,
  n.type,
  n.title,
  n.message,
  n.created_at,
  u.full_name as recipient_name,
  u.email as recipient_email
FROM notifications n
JOIN users u ON u.id = n.user_id
WHERE n.type = 'application'
ORDER BY n.created_at DESC
LIMIT 10;

-- 4. Check realtime is enabled for notifications
SELECT * FROM pg_publication_tables 
WHERE tablename = 'notifications';
