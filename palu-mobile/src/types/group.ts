export type GroupMemberRole = 'organizer' | 'member';
export type PayoutSchedule = 'biweekly' | 'monthly';
export type ContributionMode = 'fixed' | 'flex';

export type GroupPublic = {
  id: string;
  name: string;
  created_by_user_id: string;
  created_at: string;
  starts_on: string | null;
  ends_on: string | null;
  payout_schedule: PayoutSchedule;
  schedule_anchor_date: string;
  min_contribution: string;
  contribution_mode: ContributionMode;
  fixed_contribution: string | null;
  default_loan_interest_annual_pct: string | null;
};

export type GroupListItem = GroupPublic & {
  my_role: GroupMemberRole;
  member_count: number;
};

export type GroupInvite = {
  code: string;
  join_url: string | null;
};

export type GroupDetailResponse = {
  group: GroupPublic;
  my_role: GroupMemberRole;
  member_count: number;
  invite?: GroupInvite;
};

export type GroupMemberPublic = {
  user_id: string;
  username: string;
  first_name: string;
  last_name: string;
  role: GroupMemberRole;
  joined_at: string;
};

export type CreateGroupPayload = {
  name: string;
  startsOn?: string | null;
  endsOn?: string | null;
  payoutSchedule: PayoutSchedule;
  scheduleAnchorDate: string;
  minContribution: number;
  contributionMode: ContributionMode;
  fixedContribution?: number | null;
  defaultLoanInterestAnnualPct?: number | null;
};
