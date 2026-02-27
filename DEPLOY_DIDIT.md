# Deploy Didit Verification - Quick Guide

## Your Environment Variables (Already Set) ✅

```env
DIDIT_API_KEY=your_key
DIDIT_BASE_URL=your_base_url
DIDIT_WORKFLOW_ID=your_workflow_id
```

## Deploy the Webhook

```bash
# Deploy the Didit webhook function
supabase functions deploy didit-webhook

# The webhook URL will be:
# https://your-project.supabase.co/functions/v1/didit-webhook
```

## Configure Didit Dashboard

1. Go to your Didit dashboard
2. Find Webhook settings
3. Add webhook URL: `https://zlmrccfksqidgqomtrma.supabase.co/functions/v1/didit-webhook`
4. Save

## Add to Your App

### Option 1: Add to Profile Page

Create `app/profile/verification/page.tsx`:

```tsx
import { createServerClient } from '@/utils/supabase/server';
import IDVerificationFlow from '@/components/verification/IDVerificationFlow';
import { redirect } from 'next/navigation';

export default async function VerificationPage() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) redirect('/login');

  const { data: userData } = await supabase
    .from('users')
    .select('verified')
    .eq('id', user.id)
    .single();

  return (
    <div className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Identity Verification</h1>
      
      {userData?.verified ? (
        <div className="p-6 bg-green-50 border border-green-200 rounded-lg text-center">
          <div className="text-6xl mb-4">✓</div>
          <h2 className="text-2xl font-semibold text-green-800 mb-2">
            Verified
          </h2>
          <p className="text-green-700">
            Your identity has been verified
          </p>
        </div>
      ) : (
        <IDVerificationFlow userId={user.id} />
      )}
    </div>
  );
}
```

### Option 2: Add Verification Badge

Show verified status on user profiles:

```tsx
// In any component showing user info
import { createClient } from '@/utils/supabase/client';

const { data: user } = await supabase
  .from('users')
  .select('verified, full_name')
  .eq('id', userId)
  .single();

return (
  <div className="flex items-center gap-2">
    <span>{user.full_name}</span>
    {user.verified && (
      <span className="inline-flex items-center px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
        ✓ Verified
      </span>
    )}
  </div>
);
```

### Option 3: Require Verification

Require verification before certain actions:

```tsx
// Before allowing application
const { data: user } = await supabase
  .from('users')
  .select('verified')
  .eq('id', userId)
  .single();

if (!user.verified) {
  return {
    error: 'Please verify your identity before applying',
    redirectTo: '/profile/verification'
  };
}
```

## Test It

1. Go to `/profile/verification`
2. Click "Start Verification"
3. Upload ID document
4. Click "Verify with Didit"
5. Complete Didit flow
6. Webhook updates status automatically
7. User gets notification
8. `verified` badge appears

## Check Status

```sql
-- In Supabase SQL Editor
SELECT 
  u.full_name,
  u.verified,
  v.status,
  v.verification_type,
  v.created_at,
  v.verified_at
FROM users u
LEFT JOIN id_verifications v ON v.user_id = u.id
ORDER BY v.created_at DESC;
```

## Summary

✅ Environment variables configured
✅ Webhook function created
✅ Component ready
✅ Just deploy and configure webhook URL in Didit dashboard!

```bash
supabase functions deploy didit-webhook
```

Then add the verification page to your app and you're done!
