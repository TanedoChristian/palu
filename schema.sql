CREATE TYPE payout_schedule AS ENUM ('biweekly', 'monthly');

CREATE TYPE contribution_mode AS ENUM ('fixed', 'flex');

CREATE TYPE group_member_role AS ENUM ('organizer', 'member');

CREATE TYPE ledger_entry_type AS ENUM (
  'contribution',
  'loan_disbursement',
  'loan_repayment_principal',
  'loan_repayment_interest',
  'fee',
  'adjustment',
  'payout'
);

CREATE TYPE loan_request_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');

CREATE TYPE loan_status AS ENUM ('active', 'closed', 'defaulted');

CREATE TABLE public.users (
  id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  username       TEXT NOT NULL UNIQUE,
  email          TEXT NOT NULL UNIQUE,
  phone          TEXT NOT NULL UNIQUE,
  first_name     TEXT NOT NULL,
  last_name      TEXT NOT NULL,
  password_hash  TEXT NOT NULL,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.sms_otp_challenges (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  phone       TEXT NOT NULL,
  purpose     TEXT NOT NULL,
  code_hash   TEXT NOT NULL,
  expires_at  TIMESTAMPTZ NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT sms_otp_purpose_chk CHECK (purpose IN ('register', 'login'))
);

CREATE INDEX idx_sms_otp_phone_purpose ON public.sms_otp_challenges (phone, purpose);

CREATE TABLE public.groups (
  id                               UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name                             TEXT NOT NULL,
  invite_code                      TEXT NOT NULL UNIQUE,
  created_by_user_id               UUID NOT NULL REFERENCES public.users (id),
  created_at                       TIMESTAMPTZ NOT NULL DEFAULT now(),
  starts_on                        DATE,
  ends_on                          DATE,
  payout_schedule                  payout_schedule NOT NULL,
  schedule_anchor_date             DATE NOT NULL,
  min_contribution                 NUMERIC(18, 2) NOT NULL,
  contribution_mode                contribution_mode NOT NULL,
  fixed_contribution               NUMERIC(18, 2),
  default_loan_interest_annual_pct NUMERIC(7, 4)
);

CREATE TABLE public.group_members (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id        UUID NOT NULL REFERENCES public.groups (id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  role            group_member_role NOT NULL DEFAULT 'member',
  flex_commitment NUMERIC(18, 2),
  joined_at       TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (group_id, user_id)
);

CREATE TABLE public.loan_requests (
  id                   UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id             UUID NOT NULL REFERENCES public.groups (id) ON DELETE CASCADE,
  requester_member_id  UUID NOT NULL REFERENCES public.group_members (id) ON DELETE CASCADE,
  amount               NUMERIC(18, 2) NOT NULL,
  term_months          INT NOT NULL,
  note                 TEXT,
  status               loan_request_status NOT NULL DEFAULT 'pending',
  decided_at           TIMESTAMPTZ,
  decided_by_member_id UUID REFERENCES public.group_members (id),
  created_at           TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE public.loans (
  id                       UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id                 UUID NOT NULL REFERENCES public.groups (id) ON DELETE CASCADE,
  borrower_member_id       UUID NOT NULL REFERENCES public.group_members (id) ON DELETE CASCADE,
  request_id               UUID UNIQUE REFERENCES public.loan_requests (id),
  principal                NUMERIC(18, 2) NOT NULL,
  interest_rate_annual_pct NUMERIC(18, 4) NOT NULL,
  term_months              INT NOT NULL,
  status                   loan_status NOT NULL DEFAULT 'active',
  disbursed_at             TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at                TIMESTAMPTZ
);

CREATE TABLE public.loan_repayments (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  loan_id       UUID NOT NULL REFERENCES public.loans (id) ON DELETE CASCADE,
  due_date      DATE NOT NULL,
  principal_due NUMERIC(18, 2) NOT NULL,
  interest_due  NUMERIC(18, 2) NOT NULL,
  paid_at       TIMESTAMPTZ,
  sequence_no   INT NOT NULL,
  UNIQUE (loan_id, sequence_no)
);

CREATE TABLE public.ledger_entries (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  group_id    UUID NOT NULL REFERENCES public.groups (id) ON DELETE CASCADE,
  member_id   UUID REFERENCES public.group_members (id) ON DELETE SET NULL,
  entry_type  ledger_entry_type NOT NULL,
  amount      NUMERIC(18, 2) NOT NULL,
  currency    TEXT NOT NULL DEFAULT 'USD',
  occurred_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  memo        TEXT,
  loan_id     UUID REFERENCES public.loans (id) ON DELETE SET NULL
);
