-- PERSONAL MIGRATION
-- PURPOSE: Add missing columns to listings table to match the frontend form
-- This adds all fields that the ListARoom form collects but aren't in the database

-- Add rental information columns
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS monthly_rent DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS security_deposit DECIMAL(10,2),
ADD COLUMN IF NOT EXISTS rent_frequency TEXT DEFAULT 'monthly';

-- Add location columns
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS county TEXT,
ADD COLUMN IF NOT EXISTS city TEXT,
ADD COLUMN IF NOT EXISTS apartment_number TEXT,
ADD COLUMN IF NOT EXISTS area TEXT,
ADD COLUMN IF NOT EXISTS lat DECIMAL(10,8),
ADD COLUMN IF NOT EXISTS lng DECIMAL(11,8);

-- Add room details
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS room_type TEXT,
ADD COLUMN IF NOT EXISTS ensuite BOOLEAN DEFAULT false;

-- Add lease information
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS lease_duration TEXT,
ADD COLUMN IF NOT EXISTS available_from DATE;

-- Add occupancy information
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS current_males INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS current_females INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS owner_occupied BOOLEAN DEFAULT false;

-- Add property features
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS pets BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS ber_rating TEXT,
ADD COLUMN IF NOT EXISTS ber_cert_number TEXT;

-- Add media and additional info
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS images TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS videos TEXT[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS viewing_times TIMESTAMPTZ[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS house_rules TEXT,
ADD COLUMN IF NOT EXISTS nearby_facilities TEXT[] DEFAULT '{}';

-- Add availability flag
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS available BOOLEAN DEFAULT true;

-- Add user_id if it doesn't exist (for ownership)
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS user_id UUID REFERENCES public.users(id) ON DELETE CASCADE;

-- Add timestamps if they don't exist
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS created_at TIMESTAMPTZ DEFAULT NOW(),
ADD COLUMN IF NOT EXISTS updated_at TIMESTAMPTZ DEFAULT NOW();

-- Add views counter if it doesn't exist
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS views_count INTEGER DEFAULT 0;

-- Add status column if it doesn't exist
ALTER TABLE public.listings
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'active';

-- Create index on location for faster searches
CREATE INDEX IF NOT EXISTS idx_listings_location ON public.listings(county, city);

-- Create index on price for faster filtering
CREATE INDEX IF NOT EXISTS idx_listings_price ON public.listings(monthly_rent);

-- Create index on available_from for date searches
CREATE INDEX IF NOT EXISTS idx_listings_available_from ON public.listings(available_from);

-- Create index on user_id for faster owner queries
CREATE INDEX IF NOT EXISTS idx_listings_user_id ON public.listings(user_id);

-- Add comment
COMMENT ON TABLE public.listings IS 'Property listings with complete rental information';
