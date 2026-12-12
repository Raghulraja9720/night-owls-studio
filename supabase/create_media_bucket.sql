-- Provision the 'media' Storage bucket and policies (safe/idempotent)
-- Run in Supabase SQL Editor if you want uploads stored in Supabase Storage
-- instead of the automatic inline WebP fallback.

INSERT INTO storage.buckets (id, name, public)
VALUES ('media', 'media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Public Access to Media'
  ) THEN
    CREATE POLICY "Public Access to Media"
      ON storage.objects FOR SELECT
      USING (bucket_id = 'media');
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_policies WHERE schemaname = 'storage' AND tablename = 'objects' AND policyname = 'Admins can manage media storage'
  ) THEN
    CREATE POLICY "Admins can manage media storage"
      ON storage.objects FOR ALL
      USING (bucket_id = 'media' AND auth.role() = 'authenticated');
  END IF;
END $$;
