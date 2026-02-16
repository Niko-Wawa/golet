-- Enable realtime for applications table
ALTER PUBLICATION supabase_realtime ADD TABLE applications;

-- Also fix the trigger function to handle DELETE operations properly
CREATE OR REPLACE FUNCTION update_listing_applicant_count()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
DECLARE
  target_listing_id UUID;
BEGIN
  -- Determine which listing_id to update based on operation
  IF TG_OP = 'DELETE' THEN
    target_listing_id := OLD.listing_id;
  ELSE
    target_listing_id := NEW.listing_id;
  END IF;
  
  -- Update the applicants JSONB field with the current count
  UPDATE listings 
  SET applicants = jsonb_build_object(
    'count', get_listing_applicant_count(target_listing_id),
    'last_updated', NOW()
  )
  WHERE id = target_listing_id;
  
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  ELSE
    RETURN NEW;
  END IF;
END;
$$;

-- Recreate the trigger
DROP TRIGGER IF EXISTS trigger_update_applicant_count ON applications;
CREATE TRIGGER trigger_update_applicant_count
  AFTER INSERT OR UPDATE OR DELETE ON applications
  FOR EACH ROW
  EXECUTE FUNCTION update_listing_applicant_count();
