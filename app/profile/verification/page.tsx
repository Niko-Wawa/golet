'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/utils/supabase/client';
import IDVerificationFlow from '@/components/verification/IDVerificationFlow';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function VerificationPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [userData, setUserData] = useState<any>(null);
  const [verification, setVerification] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    const supabase = createClient();
    
    const { data: { user: currentUser } } = await supabase.auth.getUser();
    if (!currentUser) {
      router.push('/auth');
      return;
    }
    setUser(currentUser);

    const { data: profile } = await supabase
      .from('users')
      .select('verified, full_name')
      .eq('id', currentUser.id)
      .single();
    setUserData(profile);

    const { data: verif } = await supabase
      .from('id_verifications')
      .select('*')
      .eq('user_id', currentUser.id)
      .order('created_at', { ascending: false })
      .limit(1)
      .single();
    setVerification(verif);

    setLoading(false);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-screen">Loading...</div>;
  }

  if (!user) return null;

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <div className="mb-8">
          <Link href="/dashboard" className="text-blue-600 hover:text-blue-700 mb-4 inline-block">
            ← Back to Dashboard
          </Link>
          <h1 className="text-3xl font-bold">Identity Verification</h1>
          <p className="text-gray-600 mt-2">
            Verify your identity to increase trust and unlock premium features
          </p>
        </div>

        {userData?.verified ? (
          <div className="bg-white rounded-lg shadow-sm border p-8 text-center mb-6">
            <div className="text-6xl mb-4">✓</div>
            <h2 className="text-2xl font-semibold text-green-800 mb-2">Identity Verified</h2>
            <p className="text-gray-600 mb-4">Your identity has been successfully verified</p>
            {verification?.verified_at && (
              <p className="text-sm text-gray-500">
                Verified on {new Date(verification.verified_at).toLocaleDateString()}
              </p>
            )}
          </div>
        ) : verification?.status === 'in_progress' ? (
          <div className="bg-white rounded-lg shadow-sm border p-8 text-center mb-6">
            <div className="text-6xl mb-4">⏳</div>
            <h2 className="text-2xl font-semibold text-blue-800 mb-2">Verification In Progress</h2>
            <p className="text-gray-600">
              Your verification is being processed. You'll receive a notification once it's complete.
            </p>
          </div>
        ) : verification?.status === 'rejected' ? (
          <div className="bg-white rounded-lg shadow-sm border p-8 mb-6">
            <div className="text-center mb-6">
              <div className="text-6xl mb-4">✗</div>
              <h2 className="text-2xl font-semibold text-red-800 mb-2">Verification Failed</h2>
              {verification.rejection_reason && (
                <p className="text-sm text-red-600 mt-2">Reason: {verification.rejection_reason}</p>
              )}
            </div>
            <div className="border-t pt-6">
              <h3 className="font-semibold mb-4">Try Again</h3>
              <IDVerificationFlow userId={user.id} />
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-lg shadow-sm border p-8">
            <IDVerificationFlow userId={user.id} />
          </div>
        )}

        <div className="bg-blue-50 rounded-lg p-6 border border-blue-200">
          <h3 className="font-semibold text-lg mb-3">Benefits of Verification</h3>
          <ul className="space-y-2 text-sm text-gray-700">
            <li className="flex items-start gap-2"><span className="text-blue-600">✓</span>Increase trust with landlords and tenants</li>
            <li className="flex items-start gap-2"><span className="text-blue-600">✓</span>Get priority on applications</li>
            <li className="flex items-start gap-2"><span className="text-blue-600">✓</span>Access to premium listings</li>
            <li className="flex items-start gap-2"><span className="text-blue-600">✓</span>Verified badge on your profile</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
