'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/utils/supabase/client';
import ListARoom from '@/components/ListARoom';
import ProfileNotification from '@/components/misc/ProfileNotification';

export default function ListRoom() {
    const router = useRouter();
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        async function checkAuth() {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                router.push('/auth/signin');
                return;
            }

            setLoading(false);
        }

        checkAuth();
    }, [router]);

    if (loading) {
        return <div>Loading...</div>;
    }

    return (
        <>
            <ProfileNotification />
            <ListARoom />
        </>
    );
}
