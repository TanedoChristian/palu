-- Run in Supabase: SQL Editor → New query → paste → Run
-- Fixes: column "password_hash" does not exist (older public.users without this column)

ALTER TABLE public.users
  ADD COLUMN IF NOT EXISTS password_hash TEXT;

-- Backfill existing rows with a valid bcrypt-shaped placeholder (not a real user password).
-- Those accounts cannot log in with email/password until you set a real hash (e.g. re-register flow).
UPDATE public.users
SET password_hash = '$2b$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy'
WHERE password_hash IS NULL;

ALTER TABLE public.users
  ALTER COLUMN password_hash SET NOT NULL;
