import { createClient } from './client';
import type { Database } from '@/types_db';

type IdVerification = Database['public']['Tables']['id_verifications']['Row'];
type VerificationDocument = Database['public']['Tables']['verification_documents']['Row'];

export async function createVerificationRequest(
  userId: string,
  verificationType: 'identity' | 'address' | 'income' | 'employment' = 'identity'
) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('id_verifications')
    .insert({
      user_id: userId,
      verification_type: verificationType,
      status: 'pending'
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getUserVerifications(userId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('id_verifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data;
}

export async function uploadVerificationDocument(
  verificationId: string,
  file: File,
  documentType: string
) {
  const supabase = createClient();
  
  const fileExt = file.name.split('.').pop();
  const fileName = `${verificationId}/${documentType}_${Date.now()}.${fileExt}`;
  const filePath = `verification-documents/${fileName}`;

  const { error: uploadError } = await supabase.storage
    .from('documents')
    .upload(filePath, file);

  if (uploadError) throw uploadError;

  const { data, error } = await supabase
    .from('verification_documents')
    .insert({
      verification_id: verificationId,
      document_type: documentType,
      storage_path: filePath,
      file_name: file.name,
      file_size: file.size,
      mime_type: file.type
    })
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function updateVerificationStatus(
  verificationId: string,
  status: 'verified' | 'rejected',
  rejectionReason?: string
) {
  const supabase = createClient();
  
  const updateData: any = {
    status,
    updated_at: new Date().toISOString()
  };

  if (status === 'verified') {
    updateData.verified_at = new Date().toISOString();
  } else if (rejectionReason) {
    updateData.rejection_reason = rejectionReason;
  }

  const { data, error } = await supabase
    .from('id_verifications')
    .update(updateData)
    .eq('id', verificationId)
    .select()
    .single();

  if (error) throw error;
  return data;
}

export async function getVerificationDocuments(verificationId: string) {
  const supabase = createClient();
  
  const { data, error } = await supabase
    .from('verification_documents')
    .select('*')
    .eq('verification_id', verificationId);

  if (error) throw error;
  return data;
}

// Didit integration with your environment variables
export async function initiateDiditVerification(userId: string, verificationId: string) {
  const DIDIT_API_KEY = process.env.NEXT_PUBLIC_DIDIT_API_KEY || process.env.DIDIT_API_KEY;
  const DIDIT_BASE_URL = process.env.NEXT_PUBLIC_DIDIT_BASE_URL || process.env.DIDIT_BASE_URL;
  const DIDIT_WORKFLOW_ID = process.env.NEXT_PUBLIC_DIDIT_WORKFLOW_ID || process.env.DIDIT_WORKFLOW_ID;

  if (!DIDIT_API_KEY || !DIDIT_BASE_URL || !DIDIT_WORKFLOW_ID) {
    console.error('Missing Didit configuration:', {
      hasApiKey: !!DIDIT_API_KEY,
      hasBaseUrl: !!DIDIT_BASE_URL,
      hasWorkflowId: !!DIDIT_WORKFLOW_ID
    });
    throw new Error('Didit configuration missing. Please check your environment variables.');
  }

  try {
    // Create verification session with Didit
    const response = await fetch(`${DIDIT_BASE_URL}/api/v1/verifications`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${DIDIT_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        workflow_id: DIDIT_WORKFLOW_ID,
        reference_id: verificationId,
        user_id: userId,
        callback_url: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/didit-webhook`
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Didit API error: ${response.statusText} - ${errorText}`);
    }

    const data = await response.json();
    
    // Update verification with Didit session ID
    const supabase = createClient();
    await supabase
      .from('id_verifications')
      .update({
        provider_verification_id: data.session_id,
        status: 'in_progress'
      })
      .eq('id', verificationId);

    return {
      verificationUrl: data.verification_url || data.url,
      sessionId: data.session_id || data.id
    };
  } catch (error) {
    console.error('Didit verification error:', error);
    throw error;
  }
}
