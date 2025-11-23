'use client';

import dynamic from 'next/dynamic';
import { Suspense } from 'react';

const PostHogPageView = dynamic(() => import('../../app/PostHogPageView'), {
  ssr: false
});

export default function PostHogPageViewWrapper() {
  return (
    <Suspense fallback={null}>
      <PostHogPageView />
    </Suspense>
  );
} 