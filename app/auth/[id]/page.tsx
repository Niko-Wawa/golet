'use client';

import { useEffect, useState, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import { EnhancedAuthForm } from '@/components/misc/enhancedAuthForm';
import { AuthState } from '@/utils/types';

export default function SignIn() {
  const params = useParams();
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const id = params.id as string;

  useEffect(() => {
    async function checkAuth() {
      if (!Object.values(AuthState).includes(id as AuthState)) {
        router.push('/auth');
        return;
      }

      const currState = id as AuthState;
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();

      if (user && currState !== AuthState.ProfileSetup) {
        router.push('/');
        return;
      } else if (!user && currState === AuthState.ProfileSetup) {
        router.push('/auth');
        return;
      }

      setLoading(false);
    }

    checkAuth();
  }, [id, router]);

  if (loading) {
    return <div>Loading...</div>;
  }

  const currState = id as AuthState;

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
      <div className="w-full max-w-md mx-auto">
        <Suspense fallback={<div>Loading...</div>}>
          <EnhancedAuthForm state={currState} />
        </Suspense>
      </div>
    </div>
  );
}
