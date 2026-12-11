import { z } from 'zod';

export const isoTimestampSchema = z
  .string()
  .trim()
  .refine((val) => !Number.isNaN(Date.parse(val)), 'Enter a valid date and time.');

export const startSessionSchema = z.object({
  title: z.string().trim().max(120, 'Session title must be 120 characters or fewer.').optional(),
  startedAt: isoTimestampSchema.optional(),
});

export const volumeMlSchema = z
  .number({ error: 'Enter a valid serving volume in ml.' })
  .finite('Volume must be a finite number.')
  .min(0, 'Volume cannot be negative.')
  .max(50000, 'Volume must be 50,000 ml or less.');

export const abvPercentageSchema = z
  .number({ error: 'A valid ABV percentage is required.' })
  .finite('ABV percentage must be a finite number.')
  .min(0, 'ABV percentage must be between 0 and 100.')
  .max(100, 'ABV percentage must be between 0 and 100.');

export const consumptionEntryInputSchema = z.object({
  sessionId: z.string().min(1, 'Select or start a session first.'),
  beverageId: z.string().nullable(),
  beverageNameSnapshot: z
    .string()
    .trim()
    .min(1, 'Beverage name is required.')
    .max(200, 'Beverage name is too long.'),
  brandNameSnapshot: z.string().trim().max(200).nullable().optional(),
  categoryNameSnapshot: z.string().trim().max(100).nullable().optional(),
  abvPercentageSnapshot: abvPercentageSchema,
  sourceNameSnapshot: z.string().trim().max(200).nullable().optional(),
  verificationStatusSnapshot: z
    .enum(['verified', 'manufacturer_supplied', 'community_submitted', 'unverified', 'archived'])
    .default('verified'),
  volumeMl: volumeMlSchema,
  consumedAt: isoTimestampSchema,
  notes: z.string().trim().max(500, 'Notes must be 500 characters or fewer.').nullable().optional(),
});

export const updateConsumptionEntrySchema = z.object({
  volumeMl: volumeMlSchema,
  abvPercentageSnapshot: abvPercentageSchema,
  consumedAt: isoTimestampSchema,
  notes: z.string().trim().max(500, 'Notes must be 500 characters or fewer.').nullable().optional(),
});

export type StartSessionInput = z.infer<typeof startSessionSchema>;
export type ConsumptionEntryCreateInput = z.infer<typeof consumptionEntryInputSchema>;
export type ConsumptionEntryUpdateInput = z.infer<typeof updateConsumptionEntrySchema>;
