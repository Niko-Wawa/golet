'use client';

import { useState, useEffect } from 'react';
import { getListingApplications, updateApplicationStatus } from '@/utils/supabase/enhanced-applications';
import ApplicationStatusBadge from './ApplicationStatusBadge';
import Link from 'next/link';

interface Application {
  id: string;
  status: 'pending' | 'accepted' | 'rejected' | 'withdrawn';
  applied_at: string;
  notes?: string;
  user: {
    id: string;
    full_name: string;
    avatar_url?: string;
    occupation?: string;
    verified: boolean;
  };
  chat_room?: { id: string };
}

export default function ApplicationManager({ listingId }: { listingId: string }) {
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState<string | null>(null);

  useEffect(() => {
    loadApplications();
  }, [listingId]);

  const loadApplications = async () => {
    try {
      const data = await getListingApplications(listingId);
      setApplications(data);
    } catch (error) {
      console.error('Error loading applications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (
    applicationId: string,
    newStatus: 'accepted' | 'rejected'
  ) {
    setUpdating(applicationId);
    try {
      await updateApplicationStatus(applicationId, newStatus);
      await loadApplications();
    } catch (error) {
      console.error('Error updating status:', error);
      alert('Failed to update application status');
    } finally {
      setUpdating(null);
    }
  };

  if (loading) return <div className="p-4">Loading applications...</div>;

  if (applications.length === 0) {
    return (
      <div className="text-center py-12 text-gray-500">
        <p className="text-lg">No applications yet</p>
        <p className="text-sm mt-2">Applications will appear here when tenants apply</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h2 className="text-2xl font-bold">Applications ({applications.length})</h2>
      
      <div className="space-y-3">
        {applications.map((app) => (
          <div
            key={app.id}
            className="border rounded-lg p-4 hover:shadow-md transition"
          >
            <div className="flex items-start justify-between">
              <div className="flex gap-4 flex-1">
                <div className="w-12 h-12 rounded-full bg-gray-200 flex items-center justify-center overflow-hidden">
                  {app.user.avatar_url ? (
                    <img src={app.user.avatar_url} alt={app.user.full_name} className="w-full h-full object-cover" />
                  ) : (
                    <span className="text-xl">{app.user.full_name[0]}</span>
                  )}
                </div>
                
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <h3 className="font-semibold text-lg">{app.user.full_name}</h3>
                    {app.user.verified && (
                      <span className="text-blue-500" title="Verified user">✓</span>
                    )}
                  </div>
                  
                  {app.user.occupation && (
                    <p className="text-sm text-gray-600">{app.user.occupation}</p>
                  )}
                  
                  <p className="text-sm text-gray-500 mt-1">
                    Applied {new Date(app.applied_at).toLocaleDateString()}
                  </p>
                  
                  {app.notes && (
                    <p className="text-sm mt-2 p-2 bg-gray-50 rounded">{app.notes}</p>
                  )}
                </div>
              </div>

              <div className="flex flex-col items-end gap-2">
                <ApplicationStatusBadge status={app.status} />
                
                {app.status === 'pending' && (
                  <div className="flex gap-2">
                    <button
                      onClick={() => handleStatusChange(app.id, 'accepted')}
                      disabled={updating === app.id}
                      className="px-3 py-1 text-sm bg-green-500 text-white rounded hover:bg-green-600 disabled:opacity-50"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => handleStatusChange(app.id, 'rejected')}
                      disabled={updating === app.id}
                      className="px-3 py-1 text-sm bg-red-500 text-white rounded hover:bg-red-600 disabled:opacity-50"
                    >
                      Reject
                    </button>
                  </div>
                )}
                
                {app.chat_room && (
                  <Link
                    href={`/chat/${app.chat_room.id}`}
                    className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
                  >
                    Message
                  </Link>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
