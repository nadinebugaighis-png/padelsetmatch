DROP POLICY IF EXISTS "Players read registered community logo files" ON storage.objects;

CREATE POLICY "Players read own community logo files" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'community-logos'
  AND owner_id = (select auth.uid())::text
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);