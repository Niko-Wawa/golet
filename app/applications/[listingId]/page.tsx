'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import ApplicationManagement from '@/components/ApplicationManagement';
import ProfileNotification from '@/components/misc/ProfileNotification';

export default function ApplicationManagementPage() {
  const params = useParams();
  const router = useRouter();
  const [listing, setListing] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const listingId = params.listingId as string;

  useEffect(() => {
    async function loadData() {
      const supabase = createClient();
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        router.push('/auth/signin');
        return;
      }

      // Fetch the listing to verify ownership
      const { data: listing, error } = await supabase
        .from('listings')
        .select('*')
        .eq('id', listingId)
        .single();

      if (error || !listing) {
        router.push('/404');
        return;
      }

      if (listing.user_id !== user.id) {
        router.push('/dashboard');
        return;
      }

      setListing(listing);
      setLoading(false);
    }

    loadData();
  }, [listingId, router]);

  if (loading) {
    return <div>Loading...</div>;
  }

  if (!listing) {
    return null;
  }

  return (
    <>
      <ProfileNotification />
      <ApplicationManagement listing={listing} />
    </>
  );
} 