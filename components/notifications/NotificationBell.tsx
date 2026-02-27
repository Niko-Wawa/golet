'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/utils/supabase/client';
import { fetchNotifications, getNotificationCount, deleteNotification, handleNotificationClick } from '@/utils/supabase/notifications';
import { useRouter } from 'next/navigation';

interface Notification {
  id: string;
  type: string;
  title: string;
  message: string;
  created_at: string;
  navigation_target?: string;
  data?: any;
}

export default function NotificationBell({ userId }: { userId: string }) {
  const [count, setCount] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    loadNotifications();
    
    // Real-time subscription for new notifications
    const supabase = createClient();
    const channel = supabase
      .channel('user-notifications')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`
        },
        (payload) => {
          setNotifications(prev => [payload.new as Notification, ...prev]);
          setCount(prev => prev + 1);
          
          // Optional: Show browser notification if permission granted
          if (Notification.permission === 'granted') {
            new Notification(payload.new.title, {
              body: payload.new.message,
              icon: '/icon.png'
            });
          }
        }
      )
      .subscribe();

    return () => {
      channel.unsubscribe();
    };
  }, [userId]);

  const loadNotifications = async () => {
    try {
      const data = await fetchNotifications(userId);
      setNotifications(data);
      const unreadCount = await getNotificationCount(userId);
      setCount(unreadCount);
    } catch (error) {
      console.error('Error loading notifications:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClickLocal = async (notification: Notification) => {
    try {
      // Handle navigation
      await handleNotificationClick(notification.id, router);
      
      // Remove from list
      setNotifications(prev => prev.filter(n => n.id !== notification.id));
      setCount(prev => Math.max(0, prev - 1));
      setShowDropdown(false);
    } catch (error) {
      console.error('Error handling notification:', error);
    }
  };

  const handleDelete = async (notificationId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteNotification(notificationId);
      setNotifications(prev => prev.filter(n => n.id !== notificationId));
      setCount(prev => Math.max(0, prev - 1));
    } catch (error) {
      console.error('Error deleting notification:', error);
    }
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'application': return '📋';
      case 'message': return '💬';
      case 'application_status': return '✅';
      case 'payment': return '💳';
      default: return '🔔';
    }
  };

  return (
    <div className="relative">
      <button
        onClick={() => setShowDropdown(!showDropdown)}
        className="relative p-2 rounded-full hover:bg-gray-100 transition"
        aria-label="Notifications"
      >
        <span className="text-2xl">🔔</span>
        {count > 0 && (
          <span className="absolute top-0 right-0 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center font-bold">
            {count > 99 ? '99+' : count}
          </span>
        )}
      </button>

      {showDropdown && (
        <>
          {/* Backdrop */}
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowDropdown(false)}
          />
          
          {/* Dropdown */}
          <div className="absolute right-0 mt-2 w-96 bg-white rounded-lg shadow-xl border z-50">
            <div className="p-4 border-b flex items-center justify-between">
              <h3 className="font-semibold text-lg">Notifications</h3>
              {count > 0 && (
                <span className="text-sm text-gray-500">{count} unread</span>
              )}
            </div>
            
            <div className="max-h-[32rem] overflow-y-auto">
              {loading ? (
                <div className="p-8 text-center text-gray-500">
                  Loading...
                </div>
              ) : notifications.length === 0 ? (
                <div className="p-8 text-center text-gray-500">
                  <div className="text-4xl mb-2">📭</div>
                  <p>No notifications yet</p>
                </div>
              ) : (
                notifications.map((notif) => (
                  <div
                    key={notif.id}
                    onClick={() => handleNotificationClickLocal(notif)}
                    className="p-4 border-b hover:bg-gray-50 cursor-pointer transition group"
                  >
                    <div className="flex gap-3">
                      <div className="text-2xl flex-shrink-0">
                        {getNotificationIcon(notif.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-gray-900 mb-1">
                          {notif.title}
                        </div>
                        <div className="text-sm text-gray-600 line-clamp-2">
                          {notif.message}
                        </div>
                        <div className="text-xs text-gray-400 mt-2">
                          {formatTimeAgo(notif.created_at)}
                        </div>
                      </div>
                      <button
                        onClick={(e) => handleDelete(notif.id, e)}
                        className="opacity-0 group-hover:opacity-100 transition text-gray-400 hover:text-red-500 flex-shrink-0"
                        aria-label="Delete notification"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
            
            {notifications.length > 0 && (
              <div className="p-3 border-t text-center">
                <button
                  onClick={() => {
                    router.push('/notifications');
                    setShowDropdown(false);
                  }}
                  className="text-sm text-blue-600 hover:text-blue-700 font-medium"
                >
                  View All Notifications
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

function formatTimeAgo(dateString: string): string {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now.getTime() - date.getTime()) / 1000);

  if (seconds < 60) return 'Just now';
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ago`;
  if (seconds < 86400) return `${Math.floor(seconds / 3600)}h ago`;
  if (seconds < 604800) return `${Math.floor(seconds / 86400)}d ago`;
  
  return date.toLocaleDateString();
}
