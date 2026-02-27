-- ID Verification system with Didit integration
CREATE TABLE IF NOT EXISTS id_verifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  verification_provider VARCHAR(50) DEFAULT 'didit',
  provider_verification_id TEXT,
  status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'in_progress', 'verified', 'rejected', 'expired')),
  verification_type VARCHAR(50) DEFAULT 'identity' CHECK (verification_type IN ('identity', 'address', 'income', 'employment')),
  document_type VARCHAR(50),
  document_number_hash TEXT,
  submitted_at TIMESTAMPTZ DEFAULT NOW(),
  verified_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  rejection_reason TEXT,
  verification_data JSONB DEFAULT '{}'::jsonb,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Verification documents storage references
CREATE TABLE IF NOT EXISTS verification_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  verification_id UUID NOT NULL REFERENCES id_verifications(id) ON DELETE CASCADE,
  document_type VARCHAR(50) NOT NULL,
  storage_path TEXT NOT NULL,
  file_name TEXT,
  file_size INTEGER,
  mime_type VARCHAR(100),
  uploaded_at TIMESTAMPTZ DEFAULT NOW(),
  is_processed BOOLEAN DEFAULT false,
  processed_at TIMESTAMPTZ
);

-- Enable RLS
ALTER TABLE id_verifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE verification_documents ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Users can view their own verifications"
  ON id_verifications FOR SELECT
  USING (user_id = auth.uid());

CREATE POLICY "Users can create their own verifications"
  ON id_verifications FOR INSERT
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can update their pending verifications"
  ON id_verifications FOR UPDATE
  USING (user_id = auth.uid() AND status = 'pending');

CREATE POLICY "Users can view their own verification documents"
  ON verification_documents FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM id_verifications
      WHERE id_verifications.id = verification_documents.verification_id
      AND id_verifications.user_id = auth.uid()
    )
  );

CREATE POLICY "Users can upload documents for their verifications"
  ON verification_documents FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM id_verifications
      WHERE id_verifications.id = verification_documents.verification_id
      AND id_verifications.user_id = auth.uid()
    )
  );

-- Indexes
CREATE INDEX IF NOT EXISTS idx_id_verifications_user ON id_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_id_verifications_status ON id_verifications(status);
CREATE INDEX IF NOT EXISTS idx_verification_documents_verification ON verification_documents(verification_id);

-- Function to update user verification status
CREATE OR REPLACE FUNCTION update_user_verification_status()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'verified' AND OLD.status != 'verified' THEN
    UPDATE users
    SET verified = true
    WHERE id = NEW.user_id;
  ELSIF NEW.status = 'rejected' THEN
    UPDATE users
    SET verified = false
    WHERE id = NEW.user_id;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to sync verification status with users table
CREATE TRIGGER on_verification_status_change
  AFTER UPDATE OF status ON id_verifications
  FOR EACH ROW
  WHEN (OLD.status IS DISTINCT FROM NEW.status)
  EXECUTE FUNCTION update_user_verification_status();
