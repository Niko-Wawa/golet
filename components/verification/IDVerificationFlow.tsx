'use client';

import { useState } from 'react';
import { createVerificationRequest, uploadVerificationDocument, initiateDiditVerification } from '@/utils/supabase/verification';

export default function IDVerificationFlow({ userId }: { userId: string }) {
  const [step, setStep] = useState<'start' | 'upload' | 'didit' | 'complete'>('start');
  const [verificationId, setVerificationId] = useState<string>('');
  const [loading, setLoading] = useState(false);

  const startVerification = async () => {
    setLoading(true);
    try {
      const verification = await createVerificationRequest(userId, 'identity');
      setVerificationId(verification.id);
      setStep('upload');
    } catch (error) {
      console.error('Error starting verification:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (file: File, documentType: string) => {
    setLoading(true);
    try {
      await uploadVerificationDocument(verificationId, file, documentType);
      setStep('didit');
    } catch (error) {
      console.error('Error uploading document:', error);
    } finally {
      setLoading(false);
    }
  };

  const startDiditVerification = async () => {
    setLoading(true);
    try {
      const { verificationUrl } = await initiateDiditVerification(userId, verificationId);
      window.open(verificationUrl, '_blank');
      setStep('complete');
    } catch (error) {
      console.error('Error starting Didit verification:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto p-6">
      {step === 'start' && (
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold">Verify Your Identity</h2>
          <p className="text-gray-600">
            Complete ID verification to increase trust and unlock premium features
          </p>
          <button
            onClick={startVerification}
            disabled={loading}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? 'Starting...' : 'Start Verification'}
          </button>
        </div>
      )}

      {step === 'upload' && (
        <div className="space-y-4">
          <h2 className="text-2xl font-bold">Upload ID Document</h2>
          <p className="text-gray-600">Please upload a clear photo of your government-issued ID</p>
          <input
            type="file"
            accept="image/*"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFileUpload(file, 'government_id');
            }}
            className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-blue-50 file:text-blue-700 hover:file:bg-blue-100"
          />
        </div>
      )}

      {step === 'didit' && (
        <div className="text-center space-y-4">
          <h2 className="text-2xl font-bold">Complete Verification with Didit</h2>
          <p className="text-gray-600">
            Click below to complete your verification securely with Didit
          </p>
          <button
            onClick={startDiditVerification}
            disabled={loading}
            className="px-6 py-3 bg-blue-500 text-white rounded-lg hover:bg-blue-600 disabled:opacity-50"
          >
            {loading ? 'Opening...' : 'Verify with Didit'}
          </button>
        </div>
      )}

      {step === 'complete' && (
        <div className="text-center space-y-4">
          <div className="text-green-500 text-6xl">✓</div>
          <h2 className="text-2xl font-bold">Verification Submitted</h2>
          <p className="text-gray-600">
            Your verification is being processed. You'll receive a notification once it's complete.
          </p>
        </div>
      )}
    </div>
  );
}
