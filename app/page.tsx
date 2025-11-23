'use client';

import { useAuth } from '@/components/providers/AuthProvider';
import { HomePageWrapper } from '@/components/HomePageWrapper';

export default function LandingPage() {
  const { user } = useAuth();
  
  return <HomePageWrapper user={user} />;
}