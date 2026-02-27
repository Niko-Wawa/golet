-- Add Missing Columns and Functions
-- Run this to update existing database schema without losing data

-- Add missing columns to users table
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS first_name TEXT,
ADD COLUMN IF NOT EXISTS last_name TEXT,
ADD COLUMN IF NOT EXISTS avatar_id TEXT,
ADD COLUMN IF NOT EXISTS occupation TEXT,
ADD COLUMN IF NOT EXISTS marital_status TEXT,
ADD COLUMN IF NOT EXISTS gender TEXT,
ADD COLUMN IF NOT EXISTS smoker BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS pets BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS verified BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS successful_applications UUID[],
ADD COLUMN IF NOT EXISTS rejected_applications UUID[],
ADD COLUMN IF NOT EXISTS pending_applications UUID[],
ADD COLUMN IF NOT EXISTS owned_listings UUID[],
ADD COLUMN IF NOT EXISTS liked_listings UUID[],
ADD COLUMN IF NOT EXISTS uploaded_documents TEXT[];

-- Add missing position column to applications
ALTER TABLE public.applications 
ADD COLUMN IF NOT EXISTS position INTEGER;

-- Add view tracking function
CREATE OR REPLACE FUNCTION increment_listing_views(listing_id UUID)
RETURNS void AS $$
BEGIN
  UPDATE public.listings
  SET views = COALESCE(views, 0) + 1
  WHERE id = listing_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
