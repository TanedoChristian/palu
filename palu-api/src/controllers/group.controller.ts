import type { Request, Response, NextFunction } from 'express';
import type { z } from 'zod';

import * as groupService from '../services/group.service.js';
import { createGroupSchema, joinGroupSchema } from '../validation/group.schemas.js';
import { HttpError } from '../utils/httpError.js';

function parseBody<T>(schema: z.ZodType<T>, req: Request): T {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const first = result.error.issues[0];
    const msg = first ? `${first.path.join('.')}: ${first.message}` : 'Invalid body';
    throw new HttpError(400, msg);
  }
  return result.data;
}

function requireUserId(req: Request): string {
  const id = req.userId;
  if (!id) throw new HttpError(401, 'Unauthorized');
  return id;
}

export async function createGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = parseBody(createGroupSchema, req);
    const userId = requireUserId(req);
    const result = await groupService.createGroup(userId, {
      name: body.name,
      startsOn: body.startsOn,
      endsOn: body.endsOn,
      payoutSchedule: body.payoutSchedule,
      scheduleAnchorDate: body.scheduleAnchorDate,
      minContribution: body.minContribution,
      contributionMode: body.contributionMode,
      fixedContribution: body.fixedContribution,
      defaultLoanInterestAnnualPct: body.defaultLoanInterestAnnualPct,
    });
    res.status(201).json(result);
  } catch (err) {
    next(err);
  }
}

export async function listGroups(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = requireUserId(req);
    const groups = await groupService.listGroupsForUser(userId);
    res.json({ groups });
  } catch (err) {
    next(err);
  }
}

export async function getGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = requireUserId(req);
    const { groupId } = req.params;
    if (!groupId) throw new HttpError(400, 'groupId required');
    const detail = await groupService.getGroupDetail(userId, groupId);
    res.json(detail);
  } catch (err) {
    next(err);
  }
}

export async function listMembers(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = requireUserId(req);
    const { groupId } = req.params;
    if (!groupId) throw new HttpError(400, 'groupId required');
    const members = await groupService.listGroupMembers(userId, groupId);
    res.json({ members });
  } catch (err) {
    next(err);
  }
}

export async function joinGroup(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = parseBody(joinGroupSchema, req);
    const userId = requireUserId(req);
    const detail = await groupService.joinGroupByInviteCode(userId, body.inviteCode);
    res.status(200).json(detail);
  } catch (err) {
    next(err);
  }
}

export async function rotateInvite(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const userId = requireUserId(req);
    const { groupId } = req.params;
    if (!groupId) throw new HttpError(400, 'groupId required');
    const invite = await groupService.rotateInviteCode(userId, groupId);
    res.json({ invite });
  } catch (err) {
    next(err);
  }
}
