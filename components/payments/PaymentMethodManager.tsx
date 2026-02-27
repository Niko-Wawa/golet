'use client';

import { useState, useEffect } from 'react';
import { getUserPaymentMethods, setDefaultPaymentMethod, deletePaymentMethod } from '@/utils/supabase/enhanced-payments';

interface PaymentMethod {
  id: string;
  type: string;
  card_brand?: string;
  card_last4?: string;
  card_exp_month?: number;
  card_exp_year?: number;
  is_default: boolean;
}

export default function PaymentMethodManager({ userId }: { userId: string }) {
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadPaymentMethods();
  }, [userId]);

  const loadPaymentMethods = async () => {
    try {
      const methods = await getUserPaymentMethods(userId);
      setPaymentMethods(methods);
    } catch (error) {
      console.error('Error loading payment methods:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSetDefault = async (methodId: string) => {
    try {
      await setDefaultPaymentMethod(userId, methodId);
      await loadPaymentMethods();
    } catch (error) {
      console.error('Error setting default:', error);
    }
  };

  const handleDelete = async (methodId: string) => {
    if (!confirm('Are you sure you want to remove this payment method?')) return;
    
    try {
      await deletePaymentMethod(userId, methodId);
      await loadPaymentMethods();
    } catch (error) {
      console.error('Error deleting payment method:', error);
    }
  };

  if (loading) return <div className="p-4">Loading payment methods...</div>;

  return (
    <div className="space-y-4">
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold">Payment Methods</h2>
        <button className="px-4 py-2 bg-blue-500 text-white rounded-lg hover:bg-blue-600">
          Add New Card
        </button>
      </div>

      {paymentMethods.length === 0 ? (
        <div className="text-center py-8 text-gray-500">
          No payment methods added yet
        </div>
      ) : (
        <div className="space-y-3">
          {paymentMethods.map((method) => (
            <div
              key={method.id}
              className="flex items-center justify-between p-4 border rounded-lg hover:shadow-md transition"
            >
              <div className="flex items-center gap-4">
                <div className="text-2xl">
                  {method.card_brand === 'visa' && '💳'}
                  {method.card_brand === 'mastercard' && '💳'}
                  {method.card_brand === 'amex' && '💳'}
                </div>
                <div>
                  <div className="font-medium">
                    {method.card_brand?.toUpperCase()} •••• {method.card_last4}
                  </div>
                  <div className="text-sm text-gray-500">
                    Expires {method.card_exp_month}/{method.card_exp_year}
                  </div>
                  {method.is_default && (
                    <span className="text-xs bg-blue-100 text-blue-700 px-2 py-1 rounded">
                      Default
                    </span>
                  )}
                </div>
              </div>

              <div className="flex gap-2">
                {!method.is_default && (
                  <button
                    onClick={() => handleSetDefault(method.id)}
                    className="px-3 py-1 text-sm border rounded hover:bg-gray-50"
                  >
                    Set Default
                  </button>
                )}
                <button
                  onClick={() => handleDelete(method.id)}
                  className="px-3 py-1 text-sm text-red-600 border border-red-600 rounded hover:bg-red-50"
                >
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
