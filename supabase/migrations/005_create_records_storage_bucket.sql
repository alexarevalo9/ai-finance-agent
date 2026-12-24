-- Create the 'records' storage bucket for financial record files
INSERT INTO storage.buckets (id, name, public)
VALUES ('records', 'records', false)
ON CONFLICT (id) DO NOTHING;

-- Enable RLS for the records bucket
UPDATE storage.buckets 
SET public = false 
WHERE id = 'records';

-- Create policy for authenticated users to upload files to their own folder
CREATE POLICY "Users can upload files to their own folder" ON storage.objects
    FOR INSERT WITH CHECK (
        bucket_id = 'records' 
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

-- Create policy for users to view their own uploaded files
CREATE POLICY "Users can view their own files" ON storage.objects
    FOR SELECT USING (
        bucket_id = 'records' 
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

-- Create policy for users to update their own files
CREATE POLICY "Users can update their own files" ON storage.objects
    FOR UPDATE USING (
        bucket_id = 'records' 
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

-- Create policy for users to delete their own files
CREATE POLICY "Users can delete their own files" ON storage.objects
    FOR DELETE USING (
        bucket_id = 'records' 
        AND auth.role() = 'authenticated'
        AND (storage.foldername(name))[1] = auth.uid()::text
    );

-- Add helpful comment
COMMENT ON POLICY "Users can upload files to their own folder" ON storage.objects IS 
'Allows authenticated users to upload financial record files to their own user folder in the records bucket';

COMMENT ON POLICY "Users can view their own files" ON storage.objects IS 
'Allows users to view files they have uploaded to their folder in the records bucket';

COMMENT ON POLICY "Users can update their own files" ON storage.objects IS 
'Allows users to update files in their own folder in the records bucket';

COMMENT ON POLICY "Users can delete their own files" ON storage.objects IS 
'Allows users to delete files from their own folder in the records bucket'; 