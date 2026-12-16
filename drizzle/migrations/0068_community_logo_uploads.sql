CREATE TABLE public.community_logos (
  community_key text PRIMARY KEY CHECK (char_length(community_key) BETWEEN 3 AND 200),
  logo_path text NOT NULL UNIQUE CHECK (char_length(logo_path) BETWEEN 3 AND 300),
  uploaded_by uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX community_logos_uploaded_by_idx ON public.community_logos(uploaded_by);

GRANT SELECT, INSERT ON public.community_logos TO authenticated;
GRANT ALL ON public.community_logos TO service_role;

ALTER TABLE public.community_logos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Players read community logos" ON public.community_logos
FOR SELECT TO authenticated
USING ((select public.current_user_is_adult()));

CREATE POLICY "Players register own community logos" ON public.community_logos
FOR INSERT TO authenticated
WITH CHECK (
  uploaded_by = (select public.my_profile_id())
  AND (select public.current_user_is_adult())
  AND split_part(logo_path, '/', 1) = (
    SELECT p.user_id::text
    FROM public.profiles p
    WHERE p.id = (select public.my_profile_id())
  )
);

CREATE POLICY "Players upload own community logo files" ON storage.objects
FOR INSERT TO authenticated
WITH CHECK (
  bucket_id = 'community-logos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
  AND (select public.current_user_is_adult())
);

CREATE POLICY "Players read registered community logo files" ON storage.objects
FOR SELECT TO authenticated
USING (
  bucket_id = 'community-logos'
  AND (
    (storage.foldername(name))[1] = (select auth.uid())::text
    OR EXISTS (
      SELECT 1 FROM public.community_logos cl
      WHERE cl.logo_path = name
    )
  )
);

CREATE POLICY "Players remove own community logo files" ON storage.objects
FOR DELETE TO authenticated
USING (
  bucket_id = 'community-logos'
  AND (storage.foldername(name))[1] = (select auth.uid())::text
);