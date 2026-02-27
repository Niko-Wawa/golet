# Feature Implementation Guide

This guide covers the setup for the new features: In-app Messaging, Push Notifications, ID Verification, and Enhanced Payments.

## 1. Database Migrations

Run the migrations in order:

```bash
supabase db reset  # Reset and apply all migrations
# OR apply individually:
supabase migration up
```

Migrations created:
- `20250219000001_enhance_messaging_system.sql` - Typing indicators, reactions, attachments
- `20250219000002_push_notifications.sql` - Push tokens, preferences, delivery tracking
- `20250219000003_id_verification.sql` - ID verification with Didit integration
- `20250219000004_enhanced_payments.sql` - Payment methods, intents, invoices, refunds

## 2. Environment Variables

Add these to your `.env.local`:

```env
# Firebase Cloud Messaging (FCM)
NEXT_PUBLIC_FCM_VAPID_KEY=your_vapid_key
FCM_SERVER_KEY=your_fcm_server_key

# Didit ID Verification
DIDIT_API_KEY=your_didit_api_key
DIDIT_WEBHOOK_SECRET=your_didit_webhook_secret
NEXT_PUBLIC_DIDIT_CLIENT_ID=your_didit_client_id

# Stripe (already configured, but ensure these are set)
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=your_stripe_publishable_key
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
```

## 3. Supabase Edge Functions

Deploy the new edge functions:

```bash
# Deploy notification sender
supabase functions deploy send-notification

# Deploy application status webhook
supabase functions deploy application-status-webhook

# Deploy Didit webhook handler
supabase functions deploy didit-webhook
```

Set function secrets:

```bash
supabase secrets set FCM_SERVER_KEY=your_fcm_server_key
supabase secrets set DIDIT_WEBHOOK_SECRET=your_didit_webhook_secret
```

## 4. Storage Buckets

Create storage bucket for verification documents:

```bash
supabase storage create documents --public false
```

Or via Supabase Dashboard:
1. Go to Storage
2. Create new bucket named "documents"
3. Set as private
4. Add RLS policies for user access

## 5. Firebase Cloud Messaging Setup

### Web Push Notifications

1. Create a Firebase project at https://console.firebase.google.com
2. Enable Cloud Messaging
3. Generate Web Push certificates (VAPID keys)
4. Add `firebase-config.js`:

```javascript
import { initializeApp } from 'firebase/app';
import { getMessaging, getToken } from 'firebase/messaging';

const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID
};

const app = initializeApp(firebaseConfig);
export const messaging = getMessaging(app);
```

5. Create `public/firebase-messaging-sw.js` for service worker

### Mobile Push (Capacitor)

For Android/iOS, configure FCM in Capacitor:

```bash
npm install @capacitor/push-notifications
npx cap sync
```

## 6. Didit Integration

### Setup Steps:

1. Sign up at https://didit.me
2. Get API credentials
3. Configure webhook URL: `https://your-project.supabase.co/functions/v1/didit-webhook`
4. Set up verification flows in Didit dashboard
5. Test with sandbox mode first

### Verification Flow:

```typescript
// In your component
import { initiateDiditVerification } from '@/utils/supabase/verification';

const startVerification = async () => {
  const { verificationUrl } = await initiateDiditVerification(userId, verificationId);
  window.open(verificationUrl, '_blank');
};
```

## 7. Stripe Enhanced Integration

### Payment Methods:

```typescript
import { loadStripe } from '@stripe/stripe-js';
import { addPaymentMethod } from '@/utils/supabase/enhanced-payments';

const stripe = await loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY);

// Create payment method
const { paymentMethod } = await stripe.createPaymentMethod({
  type: 'card',
  card: cardElement,
});

// Save to database
await addPaymentMethod(userId, paymentMethod.id, {
  type: paymentMethod.type,
  card_brand: paymentMethod.card.brand,
  card_last4: paymentMethod.card.last4,
  card_exp_month: paymentMethod.card.exp_month,
  card_exp_year: paymentMethod.card.exp_year,
});
```

### Webhook Configuration:

Update `supabase/functions/stripe_webhook/index.ts` to handle new events:
- `payment_intent.succeeded`
- `payment_intent.payment_failed`
- `invoice.paid`
- `invoice.payment_failed`

## 8. Real-time Subscriptions

### Message Subscriptions:

```typescript
import { subscribeToMessages } from '@/utils/supabase/applications';

const subscription = subscribeToMessages(chatRoomId, (payload) => {
  if (payload.eventType === 'INSERT') {
    setMessages(prev => [...prev, payload.new]);
  }
});

// Cleanup
return () => subscription.then(sub => sub.unsubscribe());
```

### Typing Indicators:

```typescript
import { setTypingIndicator, subscribeToTypingIndicators } from '@/utils/supabase/enhanced-messaging';

// Set typing status
await setTypingIndicator(chatRoomId, userId, true);

// Subscribe to typing events
const typingSub = subscribeToTypingIndicators(chatRoomId, (payload) => {
  // Update UI
});
```

## 9. Component Usage

### Push Notifications:

```tsx
import PushNotificationSetup from '@/components/notifications/PushNotificationSetup';

<PushNotificationSetup userId={user.id} />
```

### ID Verification:

```tsx
import IDVerificationFlow from '@/components/verification/IDVerificationFlow';

<IDVerificationFlow userId={user.id} />
```

### Chat Room:

```tsx
import ChatRoom from '@/components/messaging/ChatRoom';

<ChatRoom chatRoomId={chatRoomId} currentUserId={user.id} />
```

### Payment Methods:

```tsx
import PaymentMethodManager from '@/components/payments/PaymentMethodManager';

<PaymentMethodManager userId={user.id} />
```

## 10. Testing

### Test Notifications:

```bash
curl -X POST https://your-project.supabase.co/functions/v1/send-notification \
  -H "Authorization: Bearer YOUR_ANON_KEY" \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "user-uuid",
    "type": "message",
    "title": "Test Notification",
    "message": "This is a test",
    "sendPush": true
  }'
```

### Test Verification:

1. Create verification request
2. Upload document
3. Trigger Didit webhook manually
4. Check user verification status

### Test Payments:

Use Stripe test cards:
- Success: `4242 4242 4242 4242`
- Decline: `4000 0000 0000 0002`

## 11. Security Considerations

- All tables have RLS policies enabled
- Webhook endpoints verify signatures
- Payment methods stored securely (only last4 digits)
- Document storage is private with user-specific access
- Push tokens are device-specific and can be revoked

## 12. Monitoring

Set up monitoring for:
- Failed notification deliveries
- Verification status changes
- Payment failures
- Message delivery rates

Use Supabase Dashboard > Logs to monitor edge function execution.

## Next Steps

1. Run migrations
2. Configure environment variables
3. Deploy edge functions
4. Set up Firebase/FCM
5. Configure Didit account
6. Test each feature individually
7. Integrate components into your app
8. Set up monitoring and alerts
