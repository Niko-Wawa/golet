import { createClient } from './client';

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

// Create a new listing
export async function createListing(listing: Listing) {
  const supabase = createClient();
  
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('listings')
    .insert({
      ...listing,
      user_id: user.id,
      status: 'active'
    })
    .select()
    .single();

  if (error) throw error;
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
    listing_id: listingId
  });

  if (error) console.error('Error tracking view:', error);
}


// Fetch all listings (for search/browse)
export async function fetchListings() {
  const supabase = createClient();

  const { data, error } = await supabase
    .from('listings')
    .select('*')
    .eq('status', 'active')
    // Remove payment filter - make listings free for now
    // .eq('payment_status', 'paid')
    .order('created_at', { ascending: false });

  return { data, error };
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
