/**
 * GOLET DATABASE SETUP - SUPABASE SQL SCHEMA
 * 
 * PURPOSE: Complete database schema for GoLet rental accommodation platform
 * 
 * SOURCES:
 * - Supabase Database docs: https://supabase.com/docs/guides/database
 * - PostgreSQL documentation: https://www.postgresql.org/docs/
 * - Supabase RLS: https://supabase.com/docs/guides/auth/row-level-security
 * - Supabase Storage: https://supabase.com/docs/guides/storage
 * 
 * PERSONAL IMPLEMENTATION:
 * - I designed this schema to support my rental platform requirements
 * - Created relationships between users, listings, applications, and messages
 * - Implemented Row Level Security (RLS) for data protection
 * - Set up storage buckets for images and documents
 * - Added indexes for query performance
 * - Created triggers for automatic profile creation and timestamp updates
 * 
 * AI ASSISTANCE:
 * - ChatGPT helped me understand RLS policy patterns
 * - Got guidance on PostgreSQL trigger functions
 * - Learned about storage bucket policies
 * - Helped optimize index placement
 * 
 * CRITICAL SECURITY:
 * - All tables use Row Level Security (RLS)
 * - Users can only access their own data or public data
 * - Storage policies prevent unauthorized file access
 * - Cascading deletes maintain referential integrity
 * 
 * TABLES:
 * 1. users - User profiles (extends Supabase auth.users)
 * 2. listings - Property listings
 * 3. applications - Rental applications
 * 4. messages - Chat messages between users
 * 5. liked_listings - User favorites
 * 6. payments - Stripe payment records
 * 
 * Run this in Supabase SQL Editor
 */

-- ORGANISATIONAL: Enable UUID extension for generating unique IDs
-- SOURCE: PostgreSQL UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ==================== TABLE DEFINITIONS ====================

-- PERSONAL: Users table design
-- PURPOSE: Store user profile information beyond Supabase auth
-- ADAPTATION: Extends auth.users with application-specific fields
CREATE TABLE IF NOT EXISTS public.users (
  -- CRITICAL: Link to Supabase auth.users with CASCADE delete
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  
  -- PERSONAL: Basic profile fields from account creation form
  first_name TEXT,
  last_name TEXT,
  full_name TEXT,
  phone TEXT,
  date_of_birth DATE,
  
  -- PERSONAL: Profile customization
  profile_picture_url TEXT,
  avatar_id TEXT,
  bio TEXT,
  
  -- PERSONAL: Professional and personal details
  occupation TEXT,
  marital_status TEXT,
  gender TEXT,
  
  -- PERSONAL: Living preferences for matching
  smoker BOOLEAN DEFAULT FALSE,
  pets BOOLEAN DEFAULT FALSE,
  
  -- PERSONAL: Identity verification status (Didit integration)
  is_verified BOOLEAN DEFAULT FALSE,
  verified BOOLEAN DEFAULT FALSE,
  verification_status TEXT DEFAULT 'pending',
  
  -- PERSONAL: Application tracking arrays
  -- AI SOURCE: ChatGPT suggested using arrays for quick access
  successful_applications UUID[],
  rejected_applications UUID[],
  pending_applications UUID[],
  
  -- PERSONAL: User's listings and favorites
  owned_listings UUID[],
  liked_listings UUID[],
  
  -- PERSONAL: Document management
  uploaded_documents TEXT[],
  
  -- ORGANISATIONAL: Standard timestamp fields
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- PERSONAL: Listings table design
-- PURPOSE: Store property listings for rent
CREATE TABLE IF NOT EXISTS public.listings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  address TEXT NOT NULL,
  city TEXT NOT NULL,
  county TEXT NOT NULL,
  eircode TEXT,
  price DECIMAL(10,2) NOT NULL,
  property_type TEXT NOT NULL,
  room_type TEXT,
  available_from DATE,
  lease_length TEXT,
  amenities TEXT[],
  images TEXT[],
  latitude DECIMAL(10,8),
  longitude DECIMAL(11,8),
  status TEXT DEFAULT 'active',
  views INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Applications table
CREATE TABLE IF NOT EXISTS public.applications (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  status TEXT DEFAULT 'pending',
  message TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(listing_id, user_id)
);

-- Messages table (for chat)
CREATE TABLE IF NOT EXISTS public.messages (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  application_id UUID REFERENCES public.applications(id) ON DELETE CASCADE NOT NULL,
  sender_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Liked listings table
CREATE TABLE IF NOT EXISTS public.liked_listings (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  listing_id UUID REFERENCES public.listings(id) ON DELETE CASCADE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id, listing_id)
);

-- Payments table
CREATE TABLE IF NOT EXISTS public.payments (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES public.users(id) ON DELETE CASCADE NOT NULL,
  listing_id UUID REFERENCES public.listings(id) ON DELETE SET NULL,
  amount DECIMAL(10,2) NOT NULL,
  currency TEXT DEFAULT 'EUR',
  status TEXT DEFAULT 'pending',
  stripe_payment_intent_id TEXT,
  stripe_session_id TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ==================== ROW LEVEL SECURITY (RLS) ====================
-- CRITICAL: Enable RLS on all tables for data protection
-- SOURCE: Supabase RLS - https://supabase.com/docs/guides/auth/row-level-security
-- PURPOSE: Ensure users can only access authorized data
-- PERSONAL: I configured these policies to match my app's security requirements

ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.liked_listings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.payments ENABLE ROW LEVEL SECURITY;

-- PERSONAL: RLS Policies for users table
-- DESIGN: Public profiles viewable, but only owner can update
CREATE POLICY "Users can view all profiles"
  ON public.users FOR SELECT
  USING (true);

CREATE POLICY "Users can update own profile"
  ON public.users FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.users FOR INSERT
  WITH CHECK (auth.uid() = id);

-- RLS Policies for listings table
CREATE POLICY "Anyone can view active listings"
  ON public.listings FOR SELECT
  USING (status = 'active' OR user_id = auth.uid());

CREATE POLICY "Authenticated users can create listings"
  ON public.listings FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

CREATE POLICY "Users can update own listings"
  ON public.listings FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own listings"
  ON public.listings FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for applications table
CREATE POLICY "Users can view own applications"
  ON public.applications FOR SELECT
  USING (
    auth.uid() = user_id OR 
    auth.uid() IN (SELECT user_id FROM public.listings WHERE id = listing_id)
  );

CREATE POLICY "Authenticated users can create applications"
  ON public.applications FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND auth.uid() = user_id);

CREATE POLICY "Users can update own applications"
  ON public.applications FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own applications"
  ON public.applications FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for messages table
CREATE POLICY "Users can view messages in their applications"
  ON public.messages FOR SELECT
  USING (
    auth.uid() IN (
      SELECT user_id FROM public.applications WHERE id = application_id
      UNION
      SELECT user_id FROM public.listings 
      WHERE id = (SELECT listing_id FROM public.applications WHERE id = application_id)
    )
  );

CREATE POLICY "Users can send messages in their applications"
  ON public.messages FOR INSERT
  WITH CHECK (
    auth.uid() = sender_id AND
    auth.uid() IN (
      SELECT user_id FROM public.applications WHERE id = application_id
      UNION
      SELECT user_id FROM public.listings 
      WHERE id = (SELECT listing_id FROM public.applications WHERE id = application_id)
    )
  );

-- RLS Policies for liked_listings table
CREATE POLICY "Users can view own liked listings"
  ON public.liked_listings FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can like listings"
  ON public.liked_listings FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can unlike listings"
  ON public.liked_listings FOR DELETE
  USING (auth.uid() = user_id);

-- RLS Policies for payments table
CREATE POLICY "Users can view own payments"
  ON public.payments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own payments"
  ON public.payments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- ==================== STORAGE BUCKETS ====================
-- PERSONAL: Create storage buckets for different file types
-- SOURCE: Supabase Storage - https://supabase.com/docs/guides/storage
-- PURPOSE: Organize file uploads by category with appropriate access levels

-- PERSONAL: Public bucket for listing images (anyone can view)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('listings', 'listings', true)
ON CONFLICT (id) DO NOTHING;

-- PERSONAL: Public bucket for profile pictures (anyone can view)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('profiles', 'profiles', true)
ON CONFLICT (id) DO NOTHING;

-- PERSONAL: Private bucket for sensitive documents (owner only)
INSERT INTO storage.buckets (id, name, public) 
VALUES ('documents', 'documents', false)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for listings bucket
CREATE POLICY "Anyone can view listing images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'listings');

CREATE POLICY "Authenticated users can upload listing images"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'listings' AND
    auth.role() = 'authenticated'
  );

CREATE POLICY "Users can update own listing images"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'listings' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own listing images"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'listings' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Storage policies for profiles bucket
CREATE POLICY "Anyone can view profile images"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'profiles');

CREATE POLICY "Users can upload own profile image"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'profiles' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can update own profile image"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'profiles' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own profile image"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'profiles' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- Storage policies for documents bucket
CREATE POLICY "Users can view own documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can upload own documents"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own documents"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'documents' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

-- ==================== PERFORMANCE INDEXES ====================
-- PERSONAL: Create indexes for frequently queried columns
-- AI SOURCE: ChatGPT helped me identify which columns to index
-- PURPOSE: Improve query performance for common operations

CREATE INDEX IF NOT EXISTS idx_listings_user_id ON public.listings(user_id);
CREATE INDEX IF NOT EXISTS idx_listings_status ON public.listings(status);
CREATE INDEX IF NOT EXISTS idx_listings_county ON public.listings(county);
CREATE INDEX IF NOT EXISTS idx_applications_user_id ON public.applications(user_id);
CREATE INDEX IF NOT EXISTS idx_applications_listing_id ON public.applications(listing_id);
CREATE INDEX IF NOT EXISTS idx_messages_application_id ON public.messages(application_id);
CREATE INDEX IF NOT EXISTS idx_liked_listings_user_id ON public.liked_listings(user_id);

-- ==================== DATABASE FUNCTIONS & TRIGGERS ====================

-- PERSONAL: Function to automatically create user profile on signup
-- SOURCE: Supabase triggers - https://supabase.com/docs/guides/database/postgres/triggers
-- PURPOSE: Create profile entry when user signs up via Supabase Auth
-- ADAPTATION: Extracts email and name from auth metadata
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create user profile on signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_listings_updated_at BEFORE UPDATE ON public.listings
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_applications_updated_at BEFORE UPDATE ON public.applications
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_payments_updated_at BEFORE UPDATE ON public.payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();


/**
 * REFERENCES FOR THIS FILE:
 * 
 * Documentation:
 * - Supabase Database: https://supabase.com/docs/guides/database
 * - PostgreSQL: https://www.postgresql.org/docs/
 * - Supabase RLS: https://supabase.com/docs/guides/auth/row-level-security
 * - Supabase Storage: https://supabase.com/docs/guides/storage
 * - PostgreSQL Triggers: https://www.postgresql.org/docs/current/trigger-definition.html
 * 
 * AI Assistance:
 * - ChatGPT: RLS policy patterns and best practices
 * - ChatGPT: Index optimization strategies
 * - ChatGPT: Trigger function syntax
 * - ChatGPT: Storage bucket policy design
 * 
 * Personal Design Decisions:
 * - Used UUID arrays for quick application tracking
 * - Separated public (listings, profiles) and private (documents) storage
 * - Implemented cascading deletes for data integrity
 * - Created indexes on frequently queried columns
 * - Designed RLS policies to balance security and usability
 * - Set up automatic profile creation on user signup
 * - Added timestamp triggers for audit trail
 * 
 * Security Considerations:
 * - All tables protected by Row Level Security
 * - Users can only modify their own data
 * - Storage policies prevent unauthorized file access
 * - Sensitive documents in private bucket
 * - Cascading deletes prevent orphaned records
 */
