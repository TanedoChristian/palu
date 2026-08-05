import { z } from 'zod';

export const payoutScheduleSchema = z.enum(['biweekly', 'monthly']);
export const contributionModeSchema = z.enum(['fixed', 'flex']);

const isoDateString = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Expected YYYY-MM-DD');

export const createGroupSchema = z
  .object({
    name: z.string().trim().min(1).max(200),
    startsOn: isoDateString.optional().nullable(),
    endsOn: isoDateString.optional().nullable(),
    payoutSchedule: payoutScheduleSchema,
    scheduleAnchorDate: isoDateString,
    minContribution: z.coerce.number().positive(),
    contributionMode: contributionModeSchema,
    fixedContribution: z.coerce.number().positive().optional().nullable(),
    defaultLoanInterestAnnualPct: z.coerce.number().min(0).max(100).optional().nullable(),
  })
  .superRefine((data, ctx) => {
    if (data.contributionMode === 'fixed') {
      if (data.fixedContribution == null || data.fixedContribution <= 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'fixedContribution is required when contributionMode is fixed',
          path: ['fixedContribution'],
        });
      }
    }
  });

export const joinGroupSchema = z.object({
  inviteCode: z.string().trim().min(4).max(32),
});
