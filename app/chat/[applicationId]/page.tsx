'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import ChatRoom from '@/components/ChatRoom';
import ProfileNotification from '@/components/misc/ProfileNotification';

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const [application, setApplication] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const applicationId = params.applicationId as string;

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        router.push('/auth/signin');
        return;
      }

      // Fetch the application to verify access and get details
      const { data: application, error } = await supabase
        .from('applications')
        .select(`
          *,
          listing:listings(property_name, user_id),
          user:users(full_name, first_name, last_name)
        `)
        .eq('id', applicationId)
        .single();

      if (error || !application) {
        router.push('/404');
        return;
      }

      // Verify user has access to this application
      if (application.user_id !== user.id && application.listing.user_id !== user.id) {
        router.push('/dashboard');
        return;
      }

      // Only allow chat for accepted applications
      if (application.status !== 'accepted') {
        router.push('/dashboard');
        return;
      }

      setApplication(application);
      setLoading(false);
    }

    loadData();
  }, [applicationId, router]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!application) {
    return null;
  }

  // Determine the other party's name
  const isApplicant = application.user_id;
  const otherPartyName = isApplicant 
    ? application.listing.property_name
    : (application.user.full_name || `${application.user.first_name} ${application.user.last_name}`.trim() || 'Applicant');

  const listingName = application.listing.property_name;

  return (
    <>
      <ProfileNotification />
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50/30 to-indigo-50/20 py-8">
        <div className="container mx-auto px-4">
          <ChatRoom
            applicationId={applicationId}
            listingName={listingName}
            applicantName={otherPartyName}
            onClose={() => window.history.back()}
          />
        </div>
      </div>
    </>
  );
} 