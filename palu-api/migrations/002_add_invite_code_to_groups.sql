-- Unique invite code per savings group (join via code or share link).
ALTER TABLE public.groups
  ADD COLUMN IF NOT EXISTS invite_code TEXT;

-- Backfill without pgcrypto (portable across managed Postgres).
UPDATE public.groups
SET invite_code = upper(substr(md5(random()::text || clock_timestamp()::text || id::text), 1, 8))
WHERE invite_code IS NULL;

ALTER TABLE public.groups
  ALTER COLUMN invite_code SET NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS groups_invite_code_key ON public.groups (invite_code);
