# Migration Guide: API Routes → Direct Supabase

## Summary
We're removing Next.js API routes and using Supabase client directly. This enables Capacitor static export while maintaining full functionality.

## What Changed

### Before (API Routes)
```typescript
// ❌ Old way - doesn't work with Capacitor
const response = await fetch('/api/listings');
const listings = await response.json();
```

### After (Direct Supabase)
```typescript
// ✅ New way - works everywhere
const supabase = createClient();
const { data: listings } = await supabase
  .from('listings')
  .select('*');
```

## Authentication

### Sign Up
```typescript
// Old: POST /api/auth/signup
// New:
const supabase = createClient();
const { data, error } = await supabase.auth.signUp({
  email: 'user@example.com',
  password: 'password123',
});
```

### Sign In
```typescript
// Old: POST /api/auth/signin
// New:
const { data, error } = await supabase.auth.signInWithPassword({
  email: 'user@example.com',
  password: 'password123',
});
```

### Sign Out
```typescript
// Old: POST /api/auth/signout
// New:
await supabase.auth.signOut();
```

### OAuth (Google, etc.)
```typescript
// Old: GET /api/auth/google
// New:
await supabase.auth.signInWithOAuth({
  provider: 'google',
  options: {
    redirectTo: `${window.location.origin}/auth/callback`
  }
});
```

## Database Operations

### Fetch Data
```typescript
// Old: GET /api/listings
// New:
const { data, error } = await supabase
  .from('listings')
  .select('*')
  .eq('status', 'active')
  .order('created_at', { ascending: false });
```

### Create Record
```typescript
// Old: POST /api/listings
// New:
const { data, error } = await supabase
  .from('listings')
  .insert({
    title: 'Room in Dublin',
    price: 800,
    user_id: user.id
  })
  .select()
  .single();
```

### Update Record
```typescript
// Old: PATCH /api/listings/[id]
// New:
const { data, error } = await supabase
  .from('listings')
  .update({ price: 850 })
  .eq('id', listingId)
  .select()
  .single();
```

### Delete Record
```typescript
// Old: DELETE /api/listings/[id]
// New:
const { error } = await supabase
  .from('listings')
  .delete()
  .eq('id', listingId);
```

## File Upload

### Upload Image
```typescript
// Old: POST /api/upload
// New:
const file = event.target.files[0];
const fileExt = file.name.split('.').pop();
const fileName = `${user.id}/${Date.now()}.${fileExt}`;

const { data, error } = await supabase.storage
  .from('listings')
  .upload(fileName, file);

// Get public URL
const { data: { publicUrl } } = supabase.storage
  .from('listings')
  .getPublicUrl(fileName);
```

### Download File
```typescript
// Old: GET /api/download/[filename]
// New:
const { data, error } = await supabase.storage
  .from('documents')
  .download(fileName);
```

## Real-time Subscriptions

### Listen for Changes
```typescript
// New feature - wasn't possible with API routes!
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
      console.log('Change received!', payload);
      // Update UI
    }
  )
  .subscribe();

// Cleanup
return () => {
  supabase.removeChannel(channel);
};
```

## Security: Row Level Security (RLS)

All security is now handled by Supabase RLS policies. Example:

```sql
-- Users can only update their own listings
CREATE POLICY "Users can update own listings"
ON listings FOR UPDATE
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Anyone can view active listings
CREATE POLICY "Anyone can view active listings"
ON listings FOR SELECT
USING (status = 'active');

-- Only authenticated users can create listings
CREATE POLICY "Authenticated users can create listings"
ON listings FOR INSERT
WITH CHECK (auth.role() = 'authenticated');
```

## Complex Queries

### Joins
```typescript
const { data } = await supabase
  .from('applications')
  .select(`
    *,
    listing:listings(*),
    user:users(*)
  `)
  .eq('user_id', user.id);
```

### Filters
```typescript
const { data } = await supabase
  .from('listings')
  .select('*')
  .gte('price', 500)
  .lte('price', 1000)
  .eq('county', 'Dublin')
  .contains('amenities', ['wifi', 'parking']);
```

### Full-text Search
```typescript
const { data } = await supabase
  .from('listings')
  .select('*')
  .textSearch('title', searchQuery);
```

## Webhooks & Background Jobs

For server-side logic (Stripe webhooks, cron jobs), use Supabase Edge Functions:

```typescript
// supabase/functions/stripe-webhook/index.ts
import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

serve(async (req) => {
  const supabase = createClient(
    Deno.env.get('SUPABASE_URL')!,
    Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
  );

  // Handle webhook
  const event = await req.json();
  
  // Update database
  await supabase
    .from('payments')
    .insert({ stripe_event_id: event.id });

  return new Response('OK');
});
```

Deploy:
```bash
supabase functions deploy stripe-webhook
```

## Environment Setup

### Local Development
```bash
# Install Docker Desktop first
# Then start Supabase
pnpm supabase:start

# Copy the output credentials to .env.local
# NEXT_PUBLIC_SUPABASE_URL=http://localhost:54321
# NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGc...

# Run dev server
pnpm dev
```

### Production
```bash
# Create Supabase project at https://supabase.com
# Get credentials from Project Settings → API
# Update .env.local with production values

# Build for Capacitor
pnpm build
npx cap sync android
```

## Testing

### Unit Tests
```typescript
import { createClient } from '@/utils/supabase/client';

// Mock Supabase client
jest.mock('@/utils/supabase/client');

test('fetches listings', async () => {
  const mockData = [{ id: 1, title: 'Test' }];
  createClient.mockReturnValue({
    from: () => ({
      select: () => Promise.resolve({ data: mockData })
    })
  });

  // Test your component
});
```

## Troubleshooting

### "Invalid API key"
- Check NEXT_PUBLIC_SUPABASE_ANON_KEY in .env.local
- Restart dev server after changing env vars

### "Row Level Security policy violation"
- Check RLS policies in Supabase dashboard
- Ensure user is authenticated
- Verify policy conditions match your query

### "CORS error"
- Add your domain to Supabase → Authentication → URL Configuration
- For Capacitor: Add `capacitor://localhost` and `http://localhost`

## Benefits

✅ **Simpler** - No backend code to maintain
✅ **Faster** - Direct database access
✅ **Real-time** - Built-in subscriptions
✅ **Offline** - Works without connection
✅ **Secure** - RLS enforces permissions
✅ **Scalable** - Supabase handles infrastructure

## Next Steps

1. Start local Supabase: `pnpm supabase:start`
2. Update .env.local with credentials
3. Test authentication flow
4. Migrate existing API calls to Supabase client
5. Set up RLS policies for your tables
6. Deploy to production
