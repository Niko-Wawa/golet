# Capacitor + Supabase Setup Summary

## What We Did

### 1. Removed API Routes & Middleware
- ❌ Deleted `app/api/*` (doesn't work with static export)
- ❌ Disabled `middleware.ts` (doesn't work with static export)
- ✅ Using Supabase client directly from components

### 2. Configured Static Export
```javascript
// next.config.js
{
  output: 'export',  // Required for Capacitor
  images: { unoptimized: true },
  trailingSlash: true
}
```

### 3. Updated Authentication
- Using `@supabase/ssr` for client-side auth
- Auth state managed by `AuthProvider`
- JWT tokens stored securely
- Works offline with token refresh

### 4. Database Access
- Direct Supabase client queries
- Row Level Security (RLS) for permissions
- Real-time subscriptions available
- Offline-first with local caching

## Quick Start

### Option 1: Local Supabase (Recommended for Development)

```bash
# 1. Install Docker Desktop (if not installed)
# Download from: https://www.docker.com/products/docker-desktop/

# 2. Run setup script
chmod +x scripts/setup-supabase.sh
./scripts/setup-supabase.sh

# 3. Copy credentials to .env.local
# The script will show you the values

# 4. Start development
pnpm dev
```

### Option 2: Cloud Supabase (Production)

```bash
# 1. Create project at https://supabase.com

# 2. Get credentials from Project Settings → API

# 3. Update .env.local:
NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co"
NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key"

# 4. Start development
pnpm dev
```

## Build & Deploy

### Web Version
```bash
# Build static site
pnpm build

# Deploy 'out' folder to:
# - Vercel
# - Netlify
# - Any static host
```

### Android App
```bash
# 1. Build static assets
pnpm build

# 2. Sync to Android
npx cap sync android

# 3. Build APK
cd android
./gradlew assembleDebug

# 4. Install to device
adb -s emulator-5554 install -r app/build/outputs/apk/debug/app-debug.apk
```

### iOS App
```bash
# 1. Build static assets
pnpm build

# 2. Sync to iOS
npx cap sync ios

# 3. Open in Xcode
npx cap open ios

# 4. Build and run from Xcode
```

## Architecture Benefits

### ✅ Pros
1. **Single Codebase** - Web + Mobile from same code
2. **No Backend** - Supabase handles everything
3. **Real-time** - Built-in subscriptions
4. **Offline** - Works without connection
5. **Secure** - RLS policies enforce permissions
6. **Scalable** - Supabase handles infrastructure
7. **Fast** - Direct database access
8. **Simple** - No API routes to maintain

### ⚠️ Considerations
1. **Vendor Lock-in** - Tied to Supabase
2. **RLS Complexity** - Need careful policy design
3. **Limited Server Logic** - Use Edge Functions if needed
4. **Query Limits** - Complex joins may need optimization

## File Structure

```
golet/
├── app/                          # Next.js pages
│   ├── page.tsx                 # Landing page
│   ├── home/                    # Search interface
│   ├── auth/                    # Authentication pages
│   ├── dashboard/               # User dashboard
│   └── ...
├── components/
│   ├── providers/
│   │   └── AuthProvider.tsx    # Auth context
│   └── ...
├── utils/
│   └── supabase/
│       ├── client.ts           # Supabase client
│       └── api.ts              # Helper functions
├── android/                     # Capacitor Android
├── ios/                         # Capacitor iOS (if added)
├── supabase/                    # Supabase config
│   ├── config.toml
│   └── migrations/             # Database migrations
├── docs/
│   ├── ARCHITECTURE.md         # Architecture details
│   ├── MIGRATION_GUIDE.md      # API → Supabase guide
│   └── CAPACITOR_SETUP_SUMMARY.md  # This file
└── .env.local                   # Environment variables
```

## Common Tasks

### Create a New Feature

1. **Add Database Table**
```sql
-- In Supabase Dashboard → SQL Editor
CREATE TABLE my_table (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id),
  created_at TIMESTAMP DEFAULT NOW()
);

-- Add RLS policy
ALTER TABLE my_table ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own records"
ON my_table FOR SELECT
USING (auth.uid() = user_id);
```

2. **Query from Component**
```typescript
const { data, error } = await supabase
  .from('my_table')
  .select('*')
  .eq('user_id', user.id);
```

### Add Authentication

```typescript
// Sign up
const { data, error } = await supabase.auth.signUp({
  email,
  password
});

// Sign in
const { data, error } = await supabase.auth.signInWithPassword({
  email,
  password
});

// Get current user
const { user } = useAuth();
```

### Upload Files

```typescript
const { data, error } = await supabase.storage
  .from('bucket-name')
  .upload(filePath, file);
```

### Real-time Updates

```typescript
useEffect(() => {
  const channel = supabase
    .channel('my-channel')
    .on('postgres_changes', {
      event: '*',
      schema: 'public',
      table: 'my_table'
    }, (payload) => {
      // Update UI
    })
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}, []);
```

## Troubleshooting

### Build Fails
```bash
# Clear cache
rm -rf .next out

# Rebuild
pnpm build
```

### Supabase Connection Error
```bash
# Check credentials in .env.local
# Restart dev server
pnpm dev
```

### Android Build Fails
```bash
# Clean gradle cache
cd android
./gradlew clean

# Rebuild
./gradlew assembleDebug
```

### Docker Issues (WSL)
```bash
# Restart Docker Desktop
# Enable WSL integration in Docker settings
```

## Resources

- [Supabase Docs](https://supabase.com/docs)
- [Capacitor Docs](https://capacitorjs.com/docs)
- [Next.js Static Export](https://nextjs.org/docs/app/building-your-application/deploying/static-exports)
- [Row Level Security](https://supabase.com/docs/guides/auth/row-level-security)

## Support

- Architecture questions: See `docs/ARCHITECTURE.md`
- Migration help: See `docs/MIGRATION_GUIDE.md`
- Android setup: See `docs/wsl-android-setup.md`
