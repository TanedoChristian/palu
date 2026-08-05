import crypto from 'node:crypto';

import type { PoolClient, QueryResultRow } from 'pg';

import { env } from '../config/env.js';
import { pool } from '../config/db.js';
import { HttpError } from '../utils/httpError.js';
import type {
  ContributionMode,
  GroupDetailResponse,
  GroupListItem,
  GroupMemberPublic,
  GroupMemberRole,
  GroupPublic,
  PayoutSchedule,
} from '../types/group.js';

const INVITE_ALPHABET = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ';

function generateInviteCode(length = 8): string {
  const bytes = crypto.randomBytes(length);
  let out = '';
  for (let i = 0; i < length; i++) {
    out += INVITE_ALPHABET[bytes[i]! % INVITE_ALPHABET.length]!;
  }
  return out;
}

function toDateString(d: unknown): string | null {
  if (d == null) return null;
  if (d instanceof Date) return d.toISOString().slice(0, 10);
  if (typeof d === 'string') return d.slice(0, 10);
  return null;
}

function toIso(d: unknown): string {
  if (d instanceof Date) return d.toISOString();
  if (typeof d === 'string') return new Date(d).toISOString();
  return String(d);
}

function mapNumeric(v: unknown): string | null {
  if (v == null) return null;
  return String(v);
}

function mapGroupRow(row: QueryResultRow): GroupPublic {
  return {
    id: String(row.id),
    name: String(row.name),
    created_by_user_id: String(row.created_by_user_id),
    created_at: toIso(row.created_at),
    starts_on: toDateString(row.starts_on),
    ends_on: toDateString(row.ends_on),
    payout_schedule: row.payout_schedule as PayoutSchedule,
    schedule_anchor_date: toDateString(row.schedule_anchor_date) ?? '',
    min_contribution: mapNumeric(row.min_contribution) ?? '0',
    contribution_mode: row.contribution_mode as ContributionMode,
    fixed_contribution: mapNumeric(row.fixed_contribution),
    default_loan_interest_annual_pct: mapNumeric(row.default_loan_interest_annual_pct),
  };
}

function buildJoinUrl(inviteCode: string): string | null {
  if (!env.publicWebJoinBase) return null;
  return `${env.publicWebJoinBase}/join/${encodeURIComponent(inviteCode)}`;
}

export interface CreateGroupInput {
  name: string;
  startsOn: string | null | undefined;
  endsOn: string | null | undefined;
  payoutSchedule: PayoutSchedule;
  scheduleAnchorDate: string;
  minContribution: number;
  contributionMode: ContributionMode;
  fixedContribution: number | null | undefined;
  defaultLoanInterestAnnualPct: number | null | undefined;
}

async function insertGroupWithInvite(
  client: PoolClient,
  creatorUserId: string,
  input: CreateGroupInput,
  inviteCode: string,
): Promise<GroupPublic> {
  const { rows } = await client.query(
    `INSERT INTO groups (
       name, invite_code, created_by_user_id,
       starts_on, ends_on,
       payout_schedule, schedule_anchor_date, min_contribution, contribution_mode,
       fixed_contribution, default_loan_interest_annual_pct
     )
     VALUES ($1, $2, $3, $4::date, $5::date, $6::payout_schedule, $7::date, $8, $9::contribution_mode, $10, $11)
     RETURNING *`,
    [
      input.name,
      inviteCode,
      creatorUserId,
      input.startsOn ?? null,
      input.endsOn ?? null,
      input.payoutSchedule,
      input.scheduleAnchorDate,
      input.minContribution,
      input.contributionMode,
      input.contributionMode === 'fixed' ? input.fixedContribution ?? null : null,
      input.defaultLoanInterestAnnualPct ?? null,
    ],
  );
  const row = rows[0];
  if (!row) throw new HttpError(500, 'Failed to create group');
  return mapGroupRow(row);
}

export async function createGroup(creatorUserId: string, input: CreateGroupInput): Promise<GroupDetailResponse> {
  for (let attempt = 0; attempt < 8; attempt++) {
    const inviteCode = generateInviteCode();
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const group = await insertGroupWithInvite(client, creatorUserId, input, inviteCode);
      await client.query(
        `INSERT INTO group_members (group_id, user_id, role)
         VALUES ($1, $2, 'organizer'::group_member_role)`,
        [group.id, creatorUserId],
      );
      await client.query('COMMIT');

      const memberCount = await getMemberCount(group.id);
      return {
        group,
        my_role: 'organizer',
        member_count: memberCount,
        invite: { code: inviteCode, join_url: buildJoinUrl(inviteCode) },
      };
    } catch (e: unknown) {
      await client.query('ROLLBACK').catch(() => undefined);
      const pgCode =
        typeof e === 'object' && e !== null && 'code' in e ? (e as { code: string }).code : '';
      if (pgCode === '23505') {
        continue;
      }
      throw e;
    } finally {
      client.release();
    }
  }
  throw new HttpError(500, 'Could not allocate a unique invite code');
}

async function getMemberCount(groupId: string): Promise<number> {
  const { rows } = await pool.query(
    `SELECT count(*)::int AS c FROM group_members WHERE group_id = $1`,
    [groupId],
  );
  return rows[0]?.c ?? 0;
}

export async function listGroupsForUser(userId: string): Promise<GroupListItem[]> {
  const { rows } = await pool.query(
    `SELECT g.*, gm.role AS my_role,
            (SELECT count(*)::int FROM group_members gm2 WHERE gm2.group_id = g.id) AS member_count
     FROM groups g
     INNER JOIN group_members gm ON gm.group_id = g.id AND gm.user_id = $1
     ORDER BY g.created_at DESC`,
    [userId],
  );
  return rows.map((row) => {
    const g = mapGroupRow(row);
    return {
      ...g,
      my_role: row.my_role as GroupMemberRole,
      member_count: Number(row.member_count ?? 0),
    };
  });
}

async function getMembership(
  userId: string,
  groupId: string,
): Promise<{ role: GroupMemberRole } | null> {
  const { rows } = await pool.query(
    `SELECT role FROM group_members WHERE group_id = $1 AND user_id = $2`,
    [groupId, userId],
  );
  const role = rows[0]?.role as GroupMemberRole | undefined;
  return role ? { role } : null;
}

export async function getGroupDetail(userId: string, groupId: string): Promise<GroupDetailResponse> {
  const { rows } = await pool.query(`SELECT * FROM groups WHERE id = $1`, [groupId]);
  const row = rows[0];
  if (!row) throw new HttpError(404, 'Group not found');

  const membership = await getMembership(userId, groupId);
  if (!membership) throw new HttpError(403, 'You are not a member of this group');

  const group = mapGroupRow(row);
  const memberCount = await getMemberCount(groupId);
  const inviteCode = String(row.invite_code);

  const base: GroupDetailResponse = {
    group,
    my_role: membership.role,
    member_count: memberCount,
  };

  if (membership.role === 'organizer') {
    return {
      ...base,
      invite: { code: inviteCode, join_url: buildJoinUrl(inviteCode) },
    };
  }
  return base;
}

export async function listGroupMembers(userId: string, groupId: string): Promise<GroupMemberPublic[]> {
  const membership = await getMembership(userId, groupId);
  if (!membership) throw new HttpError(403, 'You are not a member of this group');

  const { rows } = await pool.query(
    `SELECT u.id AS user_id, u.username, u.first_name, u.last_name,
            gm.role, gm.joined_at
     FROM group_members gm
     INNER JOIN users u ON u.id = gm.user_id
     WHERE gm.group_id = $1
     ORDER BY gm.joined_at ASC`,
    [groupId],
  );

  return rows.map((r) => ({
    user_id: String(r.user_id),
    username: String(r.username),
    first_name: String(r.first_name),
    last_name: String(r.last_name),
    role: r.role as GroupMemberRole,
    joined_at: toIso(r.joined_at),
  }));
}

export async function joinGroupByInviteCode(userId: string, rawCode: string): Promise<GroupDetailResponse> {
  const code = rawCode.trim().toUpperCase();
  if (code.length < 4) throw new HttpError(400, 'Invalid invite code');

  const { rows } = await pool.query(`SELECT * FROM groups WHERE invite_code = $1`, [code]);
  const row = rows[0];
  if (!row) throw new HttpError(404, 'No group matches this invite code');

  const groupId = String(row.id);

  const existing = await getMembership(userId, groupId);
  if (existing) {
    throw new HttpError(409, 'You are already a member of this group');
  }

  await pool.query(
    `INSERT INTO group_members (group_id, user_id, role)
     VALUES ($1, $2, 'member'::group_member_role)`,
    [groupId, userId],
  );

  return getGroupDetail(userId, groupId);
}

export async function rotateInviteCode(userId: string, groupId: string): Promise<{ code: string; join_url: string | null }> {
  const membership = await getMembership(userId, groupId);
  if (!membership) throw new HttpError(403, 'You are not a member of this group');
  if (membership.role !== 'organizer') {
    throw new HttpError(403, 'Only the organizer can rotate the invite code');
  }

  for (let attempt = 0; attempt < 8; attempt++) {
    const inviteCode = generateInviteCode();
    try {
      const { rowCount } = await pool.query(
        `UPDATE groups SET invite_code = $1 WHERE id = $2`,
        [inviteCode, groupId],
      );
      if (rowCount === 0) throw new HttpError(404, 'Group not found');
      return { code: inviteCode, join_url: buildJoinUrl(inviteCode) };
    } catch (e: unknown) {
      const pgCode =
        typeof e === 'object' && e !== null && 'code' in e ? (e as { code: string }).code : '';
      if (pgCode === '23505') continue;
      throw e;
    }
  }
  throw new HttpError(500, 'Could not allocate a unique invite code');
}
