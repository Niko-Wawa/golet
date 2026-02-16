# GoLet Capacitor Architecture

## Overview
This is a hybrid mobile/web app built with Next.js (static export) + Capacitor + Supabase.

## Architecture Decision

### Why No API Routes?
- Capacitor requires `output: 'export'` for static HTML/CSS/JS
- Next.js API routes don't work with static export
- Solution: Direct Supabase client access from the app

### Stack
```
┌─────────────────────────────────────┐
│   Capacitor App (Android/iOS/Web)  │
│   - Next.js (Static Export)         │
│   - React Components                │
│   - Supabase Client SDK             │
└──────────────┬──────────────────────┘
               │
               │ HTTPS
               ▼
┌─────────────────────────────────────┐
│         Supabase Backend            │
│   - PostgreSQL Database             │
│   - Authentication (JWT)            │
│   - Row Level Security (RLS)        │
│   - Storage (Files/Images)          │
│   - Real-time Subscriptions         │
│   - Edge Functions (if needed)      │
└─────────────────────────────────────┘
```

## Security Model

### Authentication
- Supabase Auth handles all authentication
- JWT tokens stored securely in device storage
- Auto-refresh tokens
- Social OAuth (Google, etc.)

### Authorization
- Row Level Security (RLS) policies on all tables
- Example policy:
```sql
-- Users can only see their own applications
CREATE POLICY "Users can view own applications"
ON applications FOR SELECT
USING (auth.uid() = user_id);
```

### Data Access
- All database queries go through Supabase client
- RLS policies enforce permissions server-side
- No way to bypass security (even with modified app)

## Key Files

### Environment Variables (.env.local)
```bash
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SITE_URL=https://golet.ie
```

### Supabase Client (utils/supabase/client.ts)
- Creates browser client for all database operations
- Used throughout the app for queries

### Auth Provider (components/providers/AuthProvider.tsx)
- Manages authentication state
- Provides user context to all components
- Handles token refresh

## Development Workflow

### Local Development
```bash
# Start Supabase locally (requires Docker)
pnpm supabase:start

# Run Next.js dev server
pnpm dev

# Or build for Capacitor
pnpm build
npx cap sync android
```

### Production Deployment

**Web Version:**
```bash
# Deploy to Vercel/Netlify
pnpm build
# Upload 'out' folder
```

**Mobile Version:**
```bash
# Build static assets
pnpm build

# Sync to Android
npx cap sync android
cd android
./gradlew assembleRelease

# Sync to iOS
npx cap sync ios
# Open in Xcode and build
```

## Database Schema

All tables use RLS policies. Key tables:
- `users` - User profiles
- `listings` - Room listings
- `applications` - Rental applications
- `messages` - In-app messaging
- `payments` - Payment records

## API Alternative: Supabase Edge Functions

If you need server-side logic (webhooks, cron jobs, etc.):
- Use Supabase Edge Functions (Deno runtime)
- Deploy to Supabase
- Call from app via REST

Example:
```typescript
// supabase/functions/stripe-webhook/index.ts
Deno.serve(async (req) => {
  // Handle Stripe webhook
  // Update database
  return new Response('OK');
});
```

## Offline Support

Capacitor + Supabase enables offline-first:
- Cache data locally with IndexedDB
- Queue mutations when offline
- Sync when connection restored
- Use Supabase real-time for live updates

## Migration from API Routes

Old pattern:
```typescript
// ❌ Doesn't work with static export
fetch('/api/listings')
```

New pattern:
```typescript
// ✅ Works with Capacitor
const supabase = createClient();
const { data } = await supabase
  .from('listings')
  .select('*');
```

## Benefits of This Architecture

1. **Simpler** - No backend server to maintain
2. **Scalable** - Supabase handles infrastructure
3. **Secure** - RLS policies enforce permissions
4. **Real-time** - Built-in subscriptions
5. **Offline** - Works without connection
6. **Cross-platform** - Same code for web/mobile
7. **Cost-effective** - Supabase free tier is generous

## Trade-offs

**Pros:**
- No server maintenance
- Built-in auth, storage, real-time
- Automatic scaling
- Great DX

**Cons:**
- Vendor lock-in to Supabase
- Complex queries need careful RLS design
- Can't use Next.js middleware
- Limited server-side logic (use Edge Functions)

## Recommended for:
- ✅ Mobile apps (Capacitor/React Native)
- ✅ Real-time apps (chat, notifications)
- ✅ CRUD applications
- ✅ Rapid prototyping

## Not recommended for:
- ❌ Complex server-side business logic
- ❌ Heavy data processing
- ❌ Apps requiring custom backend
- ❌ Multi-tenant with complex permissions
