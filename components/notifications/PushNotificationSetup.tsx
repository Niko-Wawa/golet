'use client';

import { useState, useEffect } from 'react';
import { registerPushToken, getNotificationPreferences, updateNotificationPreferences } from '@/utils/supabase/push-notifications';

export default function PushNotificationSetup({ userId }: { userId: string }) {
  const [preferences, setPreferences] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [permissionStatus, setPermissionStatus] = useState<'default' | 'granted' | 'denied'>('default');

  useEffect(() => {
    loadPreferences();
    checkPermission();
  }, [userId]);

  const loadPreferences = async () => {
    try {
      const prefs = await getNotificationPreferences(userId);
      setPreferences(prefs);
    } catch (error) {
      console.error('Error loading preferences:', error);
    } finally {
      setLoading(false);
    }
  };

  const checkPermission = () => {
    if ('Notification' in window) {
      setPermissionStatus(Notification.permission);
    }
  };

  const requestPermission = async () => {
    if (!('Notification' in window)) {
      alert('This browser does not support notifications');
      return;
    }

    const permission = await Notification.requestPermission();
    setPermissionStatus(permission);

    if (permission === 'granted') {
      await registerFCMToken();
    }
  };

  const registerFCMToken = async () => {
    // FCM token registration would go here
    // This is a placeholder for the actual FCM implementation
    const mockToken = `fcm_token_${Date.now()}`;
    
    try {
      await registerPushToken(userId, mockToken, 'web', {
        userAgent: navigator.userAgent,
        platform: navigator.platform
      });
      alert('Push notifications enabled!');
    } catch (error) {
      console.error('Error registering token:', error);
    }
  };

  const handlePreferenceChange = async (key: string, value: boolean) => {
    try {
      const updated = await updateNotificationPreferences(userId, {
        [key]: value
      });
      setPreferences(updated);
    } catch (error) {
      console.error('Error updating preferences:', error);
    }
  };

  if (loading) return <div className="p-4">Loading...</div>;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold mb-4">Notification Settings</h2>
        
        {permissionStatus !== 'granted' && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg mb-4">
            <p className="text-sm mb-2">Enable push notifications to stay updated</p>
            <button
              onClick={requestPermission}
              className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
            >
              Enable Push Notifications
            </button>
          </div>
        )}
      </div>

      <div className="space-y-4">
        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div>
            <div className="font-medium">Push Notifications</div>
            <div className="text-sm text-gray-500">Receive notifications on this device</div>
          </div>
          <input
            type="checkbox"
            checked={preferences?.push_enabled || false}
            onChange={(e) => handlePreferenceChange('push_enabled', e.target.checked)}
            className="w-5 h-5"
          />
        </div>

        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div>
            <div className="font-medium">Application Updates</div>
            <div className="text-sm text-gray-500">Get notified about application status changes</div>
          </div>
          <input
            type="checkbox"
            checked={preferences?.application_updates || false}
            onChange={(e) => handlePreferenceChange('application_updates', e.target.checked)}
            className="w-5 h-5"
          />
        </div>

        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div>
            <div className="font-medium">Messages</div>
            <div className="text-sm text-gray-500">Get notified about new messages</div>
          </div>
          <input
            type="checkbox"
            checked={preferences?.message_notifications || false}
            onChange={(e) => handlePreferenceChange('message_notifications', e.target.checked)}
            className="w-5 h-5"
          />
        </div>

        <div className="flex items-center justify-between p-4 border rounded-lg">
          <div>
            <div className="font-medium">Payment Notifications</div>
            <div className="text-sm text-gray-500">Get notified about payments and invoices</div>
          </div>
          <input
            type="checkbox"
            checked={preferences?.payment_notifications || false}
            onChange={(e) => handlePreferenceChange('payment_notifications', e.target.checked)}
            className="w-5 h-5"
          />
        </div>
      </div>
    </div>
  );
}
