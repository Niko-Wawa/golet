# API Usage Examples (No API Routes Needed!)

All these functions work directly with Supabase - no backend API needed.

## Authentication

```typescript
import { createClient } from '@/utils/supabase/client';

// Sign up
const supabase = createClient();
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'password123'
});

// Sign in
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123'
});

// Sign out
await supabase.auth.signOut();

// Get current user
const { data: { user } } = await supabase.auth.getUser();
```

## User Profile

```typescript
import { 
  getUserProfile, 
  updateUserProfile, 
  uploadProfilePicture 
} from '@/utils/supabase/users';

// Get profile
const profile = await getUserProfile();

// Update profile
await updateUserProfile({
  full_name: 'John Doe',
  phone: '+353 123 456 789',
  bio: 'Looking for a room in Dublin'
});

// Upload profile picture
const file = event.target.files[0];
const url = await uploadProfilePicture(file);
```

## Listings

```typescript
import { 
  createListing, 
  updateListing, 
  getListings,
  uploadListingImage 
} from '@/utils/supabase/listings';

// Create listing
const listing = await createListing({
  title: 'Spacious Room in Dublin City Centre',
  description: 'Beautiful room with ensuite...',
  address: '123 Main Street',
  city: 'Dublin',
  county: 'Dublin',
  price: 800,
  property_type: 'apartment',
  room_type: 'ensuite',
  amenities: ['wifi', 'parking', 'washing_machine']
});

// Upload images
const imageUrl = await uploadListingImage(file, listing.id);

// Update listing with images
await updateListing(listing.id, {
  images: [imageUrl]
});

// Get all listings
const listings = await getListings();

// Get filtered listings
const dublinListings = await getListings({
  county: 'Dublin',
  minPrice: 500,
  maxPrice: 1000
});
```

## Applications

```typescript
import { 
  createApplication, 
  getMyApplications,
  updateApplicationStatus,
  withdrawApplication 
} from '@/utils/supabase/applications';

// Apply to listing
await createApplication(listingId, 'Hi, I am interested in this room...');

// Get my applications
const applications = await getMyApplications();

// Landlord: Update application status
await updateApplicationStatus(applicationId, 'accepted');

// Tenant: Withdraw application
await withdrawApplication(applicationId);
```

## Messaging

```typescript
import { 
  sendMessage, 
  getMessages,
  subscribeToMessages 
} from '@/utils/supabase/applications';

// Send message
await sendMessage(applicationId, 'Hello, is the room still available?');

// Get all messages
const messages = await getMessages(applicationId);

// Real-time subscription
const unsubscribe = subscribeToMessages(applicationId, (newMessage) => {
  console.log('New message:', newMessage);
  // Update UI
});

// Cleanup
unsubscribe();
```

## Component Example

```typescript
'use client';

import { useState, useEffect } from 'react';
import { getListings } from '@/utils/supabase/listings';
import { useAuth } from '@/components/providers/AuthProvider';

export default function ListingsPage() {
  const [listings, setListings] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    async function fetchListings() {
      try {
        const data = await getListings();
        setListings(data);
      } catch (error) {
        console.error('Error:', error);
      } finally {
        setLoading(false);
      }
    }

    fetchListings();
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {listings.map(listing => (
        <div key={listing.id}>
          <h2>{listing.title}</h2>
          <p>€{listing.price}/month</p>
        </div>
      ))}
    </div>
  );
}
```

## Form Example

```typescript
'use client';

import { useState } from 'react';
import { createListing } from '@/utils/supabase/listings';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/use-toast';

export default function CreateListingForm() {
  const router = useRouter();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);

    const formData = new FormData(e.currentTarget);
    
    try {
      const listing = await createListing({
        title: formData.get('title') as string,
        description: formData.get('description') as string,
        address: formData.get('address') as string,
        city: formData.get('city') as string,
        county: formData.get('county') as string,
        price: Number(formData.get('price')),
        property_type: formData.get('property_type') as string,
      });

      toast({
        title: 'Success!',
        description: 'Listing created successfully'
      });

      router.push(`/listings/${listing.id}`);
    } catch (error) {
      toast({
        title: 'Error',
        description: error.message,
        variant: 'destructive'
      });
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input name="title" required />
      <textarea name="description" required />
      <input name="address" required />
      <input name="city" required />
      <select name="county" required>
        <option value="Dublin">Dublin</option>
        <option value="Cork">Cork</option>
        {/* ... */}
      </select>
      <input name="price" type="number" required />
      <button type="submit" disabled={loading}>
        {loading ? 'Creating...' : 'Create Listing'}
      </button>
    </form>
  );
}
```

## Error Handling

```typescript
import { PostgrestError } from '@supabase/supabase-js';

try {
  const data = await createListing(listingData);
} catch (error) {
  if (error instanceof Error) {
    // Handle Supabase errors
    const pgError = error as PostgrestError;
    
    if (pgError.code === '23505') {
      // Unique constraint violation
      toast({ title: 'Duplicate entry' });
    } else if (pgError.code === '42501') {
      // Permission denied (RLS policy)
      toast({ title: 'Permission denied' });
    } else {
      toast({ title: error.message });
    }
  }
}
```

## Real-time Updates

```typescript
'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';

export default function LiveListings() {
  const [listings, setListings] = useState([]);
  const supabase = createClient();

  useEffect(() => {
    // Initial fetch
    async function fetchListings() {
      const { data } = await supabase
        .from('listings')
        .select('*')
        .eq('status', 'active');
      setListings(data || []);
    }
    fetchListings();

    // Subscribe to changes
    const channel = supabase
      .channel('listings-changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'listings'
        },
        (payload) => {
          if (payload.eventType === 'INSERT') {
            setListings(prev => [payload.new, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setListings(prev => 
              prev.map(l => l.id === payload.new.id ? payload.new : l)
            );
          } else if (payload.eventType === 'DELETE') {
            setListings(prev => 
              prev.filter(l => l.id !== payload.old.id)
            );
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  return (
    <div>
      {listings.map(listing => (
        <div key={listing.id}>{listing.title}</div>
      ))}
    </div>
  );
}
```

## Benefits

✅ **No API routes needed** - Direct database access
✅ **Type-safe** - Full TypeScript support
✅ **Real-time** - Built-in subscriptions
✅ **Secure** - RLS policies enforce permissions
✅ **Fast** - No extra network hop
✅ **Offline** - Works with local caching
✅ **Simple** - Less code to maintain
