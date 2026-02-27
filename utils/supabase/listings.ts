/**
 * PROPERTY LISTINGS UTILITIES
 * 
 * PURPOSE: Helper functions for property listing operations
 * 
 * SOURCES:
 * - Supabase Database API: https://supabase.com/docs/reference/javascript/select
 * - Supabase Storage API: https://supabase.com/docs/reference/javascript/storage-from-upload
 * - Supabase RPC: https://supabase.com/docs/reference/javascript/rpc
 * 
 * PERSONAL IMPLEMENTATION:
 * - I created these utility functions for property listing management
 * - Simplified API for CRUD operations on listings
 * - Integrated with Supabase Storage for property images
 * - Added filtering and search capabilities
 * - Implemented view tracking with RPC function
 * 
 * AI ASSISTANCE:
 * - ChatGPT helped with TypeScript interface design
 * - Got guidance on query filtering patterns
 * - Learned about Supabase joins for user data
 * 
 * FUNCTIONS:
 * - createListing: Create new property listing
 * - updateListing: Update listing details
 * - deleteListing: Remove listing
 * - getListings: Get all listings with filters
 * - getListing: Get single listing with owner info
 * - getMyListings: Get current user's listings
 * - uploadListingImage: Upload property images
 * - trackListingView: Increment view counter
 * - fetchListings: Simple fetch for search/browse
 * - debugListings: Debug helper function
 */

import { createClient } from './client';

// PERSONAL: Listing interface
// PURPOSE: Type definition for property listing data
export interface Listing {
  id?: string;
  user_id?: string;
  title: string;
  description: string;
  address: string;
  city: string;
  county: string;
  eircode?: string;
  price: number;
  property_type: string;
  room_type?: string;
  available_from?: string;
  lease_length?: string;
  amenities?: string[];
  images?: string[];
  latitude?: number;
  longitude?: number;
  status?: string;
}

// PERSONAL: Create a new property listing
// SOURCE: Supabase insert - https://supabase.com/docs/reference/javascript/insert
export async function createListing(
  listing: Listing,
  imageFiles: File[] = [],
  videoFiles: File[] = []
) {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  console.log('📸 Starting image upload process...');
  console.log('Number of image files:', imageFiles.length);

  // Upload images to storage and get URLs
  const imageUrls: string[] = [];
  for (let i = 0; i < imageFiles.length; i++) {
    const file = imageFiles[i];
    try {
      console.log(`Uploading image ${i + 1}/${imageFiles.length}:`, file.name);
      
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      
      console.log('Storage path:', fileName);
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('listings')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });
      
      if (uploadError) {
        console.error('❌ Image upload error:', uploadError);
        throw uploadError;
      }
      
      console.log('✅ Upload successful:', uploadData);
      
      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from('listings')
        .getPublicUrl(fileName);
      
      console.log('📍 Public URL:', publicUrl);
      imageUrls.push(publicUrl);
    } catch (error) {
      console.error('❌ Error uploading image:', error);
      throw new Error(`Failed to upload image ${file.name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  console.log('✅ All images uploaded. URLs:', imageUrls);

  // Upload videos to storage and get URLs
  const videoUrls: string[] = [];
  for (let i = 0; i < videoFiles.length; i++) {
    const file = videoFiles[i];
    try {
      console.log(`Uploading video ${i + 1}/${videoFiles.length}:`, file.name);
      
      const fileExt = file.name.split('.').pop();
      const fileName = `${user.id}/videos/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('listings')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });
      
      if (uploadError) {
        console.error('❌ Video upload error:', uploadError);
        throw uploadError;
      }
      
      console.log('✅ Video upload successful:', uploadData);
      
      const { data: { publicUrl } } = supabase.storage
        .from('listings')
        .getPublicUrl(fileName);
      
      console.log('📍 Video URL:', publicUrl);
      videoUrls.push(publicUrl);
    } catch (error) {
      console.error('❌ Error uploading video:', error);
      throw new Error(`Failed to upload video ${file.name}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  console.log('✅ All videos uploaded. URLs:', videoUrls);

  // Map all frontend fields to database columns
  const dbListing = {
    // Basic info
    property_name: listing.property_name || listing.address,
    property_type: listing.property_type,
    description: listing.description || '',
    size: listing.size || 0,
    
    // Location
    address: listing.address,
    apartment_number: listing.apartment_number,
    area: listing.area,
    city: listing.city,
    county: listing.county,
    eircode: listing.eircode || '',
    lat: listing.lat,
    lng: listing.lng,
    
    // Rental info
    monthly_rent: listing.monthly_rent,
    security_deposit: listing.security_deposit,
    rent_frequency: listing.rent_frequency || 'monthly',
    
    // Room details
    room_type: listing.room_type,
    ensuite: listing.ensuite || false,
    
    // Lease info
    lease_duration: listing.lease_duration,
    available_from: listing.available_from,
    
    // Occupancy
    current_males: listing.current_males || 0,
    current_females: listing.current_females || 0,
    owner_occupied: listing.owner_occupied || false,
    occupants: (listing.current_males || 0) + (listing.current_females || 0),
    
    // Features
    pets: listing.pets || false,
    ber_rating: listing.ber_rating,
    ber_cert_number: listing.ber_cert_number,
    amenities: listing.amenities || [],
    nearby_facilities: listing.nearby_facilities || [],
    
    // Media and additional - now using uploaded URLs
    images: imageUrls,
    videos: videoUrls,
    viewing_times: listing.viewing_times || [],
    house_rules: listing.house_rules,
    
    // Status
    active: true,
    available: listing.available !== false,
    verified: false,
    status: 'active',
    
    // Ownership
    user_id: user.id,
    applicants: []
  };

  console.log('💾 Saving listing to database with image URLs:', dbListing.images);

  const { data, error } = await supabase
    .from('listings')
    .insert(dbListing)
    .select()
    .single();

  if (error) throw error;
  
  console.log('✅ Listing created successfully with ID:', data.id);
  return data;
}

// Update a listing
export async function updateListing(id: string, updates: Partial<Listing>) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('listings')
    .update(updates)
    .eq('id', id)
    .select()
    .single();

  if (error) throw error;
  return data;
}

// Delete a listing
export async function deleteListing(id: string) {
  const supabase = createClient();

  const { error } = await supabase
    .from('listings')
    .delete()
    .eq('id', id);

  if (error) throw error;
}

// Get all listings
export async function getListings(filters?: {
  county?: string;
  minPrice?: number;
  maxPrice?: number;
  propertyType?: string;
}) {
  const supabase = createClient();

  let query = supabase
    .from('listings')
    .select('*, users(full_name, profile_picture_url)')
    .eq('status', 'active')
    .order('created_at', { ascending: false });

  if (filters?.county) {
    query = query.eq('county', filters.county);
  }
  if (filters?.minPrice) {
    query = query.gte('price', filters.minPrice);
  }
  if (filters?.maxPrice) {
    query = query.lte('price', filters.maxPrice);
  }
  if (filters?.propertyType) {
    query = query.eq('property_type', filters.propertyType);
  }

  const { data, error } = await query;

  if (error) throw error;
  return data;
}

// Get single listing
export async function getListing(id: string) {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('listings')
    .select('*, users(full_name, email, phone, profile_picture_url)')
    .eq('id', id)
    .single();

  if (error) throw error;
  return data;
}

// Get user's own listings
export async function getMyListings() {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('listings')
    .select('*')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

// Upload listing images
export async function uploadListingImage(file: File, listingId: string) {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const fileExt = file.name.split('.').pop();
  const fileName = `${user.id}/${listingId}/${Date.now()}.${fileExt}`;

  const { data, error } = await supabase.storage
    .from('listings')
    .upload(fileName, file);

  if (error) throw error;

  // Get public URL
  const { data: { publicUrl } } = supabase.storage
    .from('listings')
    .getPublicUrl(fileName);

  return publicUrl;
}

// Track listing view
export async function trackListingView(listingId: string) {
  const supabase = createClient();

  const { error } = await supabase.rpc('increment_listing_views', {
    listing_uuid: listingId
  });

  if (error) {
    console.error('Error tracking view:', error);
  } else {
    console.log('✅ View tracked for listing:', listingId);
  }
}


// Fetch all listings (for search/browse)
export async function fetchListings() {
  const supabase = createClient();

  // First fetch the listings
  const { data: listings, error } = await supabase
    .from('listings')
    .select('*')
    .eq('status', 'active')
    // Remove payment filter - make listings free for now
    // .eq('payment_status', 'paid')
    .order('created_at', { ascending: false });

  if (error || !listings) {
    return { data: listings, error };
  }

  // Then enrich each listing with stats (applicant count and views)
  const listingsWithStats = await Promise.all(
    listings.map(async (listing) => {
      try {
        const { data: statsData } = await supabase.rpc('get_listing_stats', {
          listing_uuid: listing.id
        });

        const stats = statsData && statsData.length > 0 ? statsData[0] : null;
        
        return {
          ...listing,
          applicants: {
            count: stats?.applicant_count || 0
          },
          views_count: stats?.views_count || listing.views_count || 0
        };
      } catch (error) {
        console.error(`Error getting stats for listing ${listing.id}:`, error);
        return {
          ...listing,
          applicants: { count: 0 },
          views_count: listing.views_count || 0
        };
      }
    })
  );

  return { data: listingsWithStats, error: null };
}

// Debug function to check listings
export async function debugListings() {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('listings')
    .select('*')
    .limit(10);

  return { data, error };
}

/**
 * REFERENCES FOR THIS FILE:
 * 
 * Documentation:
 * - Supabase Database API: https://supabase.com/docs/reference/javascript/select
 * - Supabase Storage API: https://supabase.com/docs/reference/javascript/storage-from-upload
 * - Supabase RPC: https://supabase.com/docs/reference/javascript/rpc
 * - Supabase Filters: https://supabase.com/docs/reference/javascript/using-filters
 * 
 * AI Assistance:
 * - ChatGPT: TypeScript interface design for Listing
 * - ChatGPT: Query filtering patterns (gte, lte, eq)
 * - ChatGPT: Supabase joins for related data
 * - ChatGPT: File upload patterns for multiple images
 * 
 * Personal Implementation:
 * - Created simplified API for listing CRUD operations
 * - Implemented flexible filtering system (county, price range, property type)
 * - Added view tracking with RPC function
 * - Integrated storage upload for property images
 * - Designed query to include owner information
 * - Added debug function for troubleshooting
 * - Made listings free (removed payment filter)
 */
