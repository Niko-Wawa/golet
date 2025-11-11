'use client';

import { Suspense } from 'react';
import ProfileNotification from '@/components/misc/ProfileNotification';
import SearchPageWrapper from '@/components/search/SearchPageWrapper';

export default function SearchPage() {
    return (
        <>
            <ProfileNotification />
            <Suspense fallback={<div>Loading search...</div>}>
                <SearchPageWrapper />
            </Suspense>
        </>
    );
}

