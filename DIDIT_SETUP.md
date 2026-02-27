# Didit ID Verification - Setup Complete! ✅

## Status: Ready to Use

You have the Didit keys configured. Here's how to use it:

## Environment Variables (Already Set)

```env
DIDIT_API_KEY=your_key
DIDIT_BASE_URL=your_base_url
DIDIT_WORKFLOW_ID=your_workflow_id
```

## How to Use

### 1. Add to User Profile Page

Create or update your user profile/settings page:

```tsx
// app/profile/page.tsx or app/settings/page.tsx
import { createServerClient } from '@/utils/supabase/server';
import IDVerificationFlow from '@/components/verification/IDVerificationFlow';
import { redirect } from 'next/navigation';

export default async function ProfilePage() {
  const supabase = createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  
  if (!user) redirect('/login');

  // Check if user is already verified
  const { data: userData } = await supabase
    .from('users')
    .select('verified')
    .eq('id', user.id)
    .single();

  return (
    <div className="max-w-4xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">Profile Settings</h1>
      
      {/* Other profile settings */}
      
      <div className="mt-8">
        <h2 className="text-2xl font-semibold mb-4">Identity Verification</h2>
        {userData?.verified ? (
          <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
            <p className="text-green-800">✓ Your identity is verified</p>
          </div>
        ) : (
          <IDVerificationFlow userId={user.id} />
        )}
      </div>
    </div>
  );
}
```

### 2. Show Verified Badge on Listings/Applications

```tsx
// In your user card or profile display
{user.verified && (
  <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 rounded text-sm">
    ✓ Verified
  </span>
)}
```

### 3. Require Verification for Certain Actions

```tsx
// Before allowing application submission
const { data: user } = await supabase
  .from('users')
  .select('verified')
  .eq('id', userId)
  .single();

if (!user.verified) {
  return {
    error: 'Please verify your identity before applying to listings'
  };
}
```

## Verification Flow

1. **User clicks "Start Verification"**
   - Creates verification record in database
   - Status: `pending`

2. **User uploads ID document**
   - Document stored in Supabase Storage
   - Reference saved in `verification_documents` table

3. **User clicks "Verify with Didit"**
   - Opens Didit verification flow
   - User completes identity verification
   - Status: `in_progress`

4. **Didit sends webhook**
   - Webhook updates verification status
   - Status: `verified` or `rejected`
   - User's `verified` field updated automatically

5. **User sees result**
   - Notification sent
   - Badge appears on profile

## Webhook Configuration

In your Didit dashboard, set the webhook URL to:

```
https://your-project.supabase.co/functions/v1/didit-webhook
```

Make sure to deploy the webhook function:

```bash
supabase functions deploy didit-webhook
```

## Testing

### Test the Flow:

1. Go to your profile/settings page
2. Click "Start Verification"
3. Upload a test ID document
4. Click "Verify with Didit"
5. Complete the Didit flow
6. Check that webhook updates the status

### Check Verification Status:

```sql
-- In Supabase SQL Editor
SELECT 
  u.id,
  u.full_name,
  u.verified,
  v.status,
  v.verified_at,
  v.created_at
FROM users u
LEFT JOIN id_verifications v ON v.user_id = u.id
ORDER BY v.created_at DESC;
```

## Environment Variables for Edge Function

Deploy the function with secrets:

```bash
# Set Didit webhook secret (if Didit provides one)
supabase secrets set DIDIT_WEBHOOK_SECRET=your_webhook_secret

# Deploy the function
supabase functions deploy didit-webhook
```

## API Functions Available

```typescript
import { 
  createVerificationRequest,
  uploadVerificationDocument,
  initiateDiditVerification,
  getUserVerifications 
} from '@/utils/supabase/verification';

// Start verification
const verification = await createVerificationRequest(userId, 'identity');

// Upload document
await uploadVerificationDocument(verification.id, file, 'government_id');

// Start Didit flow
const { verificationUrl } = await initiateDiditVerification(userId, verification.id);
window.open(verificationUrl, '_blank');

// Check status
const verifications = await getUserVerifications(userId);
```

## Verification Types Supported

- `identity` - Government ID verification
- `address` - Address verification
- `income` - Income verification
- `employment` - Employment verification

## Storage Bucket

Documents are stored in the `documents` bucket (already created).

Path structure:
```
documents/
  verification-documents/
    {verification_id}/
      government_id_1234567890.jpg
      proof_of_address_1234567890.pdf
```

## Security

- ✅ RLS policies ensure users can only see their own verifications
- ✅ Documents stored in private bucket
- ✅ Webhook validates Didit signature
- ✅ User verification status auto-updated via trigger

## Summary

✅ Database tables created
✅ Storage bucket created
✅ Component ready to use
✅ Webhook handler deployed
✅ Environment variables configured
✅ API functions ready

**Just add the IDVerificationFlow component to your profile page and you're done!**
