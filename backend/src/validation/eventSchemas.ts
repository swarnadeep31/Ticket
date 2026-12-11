import { z } from 'zod';
import { EVENT_CATEGORIES } from '../repositories/eventRepository.js';

const text = (max: number) => z.string().trim().min(1, 'is required').max(max);

/** Accepts any ISO-8601 date-time with offset and normalises it to UTC. */
const isoDateTime = z
  .string()
  .refine((v) => !Number.isNaN(Date.parse(v)) && /^\d{4}-\d{2}-\d{2}T/.test(v), {
    message: 'must be an ISO-8601 date-time',
  })
  .transform((v) => new Date(v).toISOString());

/** True when `value` has no more than two decimal places (tolerating float noise). */
const hasAtMostTwoDecimals = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

const price = z
  .number('must be a number')
  .nonnegative('must not be negative')
  .refine(hasAtMostTwoDecimals, { message: 'must have at most two decimal places' });

const eventFields = {
  code: z
    .string()
    .trim()
    .min(1, 'is required')
    .max(30)
    .regex(/^[A-Za-z0-9_-]+$/, 'may contain only letters, numbers, dashes and underscores'),
  name: text(150),
  venue: text(150),
  category: z.enum(EVENT_CATEGORIES, `must be one of: ${EVENT_CATEGORIES.join(', ')}`),
  startsAt: isoDateTime,
  ticketPrice: price,
};

export const createEventSchema = z.object({
  ...eventFields,
  seatsAvailable: z.number().int('must be a whole number').nonnegative('must not be negative'),
});

/** Seats are deliberately excluded: they only change via bookings and add-seats. */
export const updateEventSchema = z
  .strictObject(
    Object.fromEntries(
      Object.entries(eventFields).map(([k, schema]) => [k, schema.optional()]),
    ) as { [K in keyof typeof eventFields]: z.ZodOptional<(typeof eventFields)[K]> },
    {
      error: (issue) =>
        issue.code === 'unrecognized_keys'
          ? `Field(s) cannot be updated: ${issue.keys.join(', ')}`
          : undefined,
    },
  )
  .refine((v) => Object.values(v).some((x) => x !== undefined), {
    message: 'Provide at least one field to update',
  });

export const idParamSchema = z.coerce
  .number('must be a number')
  .int('must be a whole number')
  .positive('must be positive');

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Date filter accepting either a date (YYYY-MM-DD, interpreted in UTC) or a full date-time.
 * A bare `to` date covers the whole day, so ranges are inclusive.
 */
const dateBound = (edge: 'start' | 'end') =>
  z
    .string()
    .refine((v) => !Number.isNaN(Date.parse(v)), { message: 'must be a valid date' })
    .transform((v) => {
      if (!DATE_ONLY.test(v)) return new Date(v).toISOString();
      return edge === 'start' ? `${v}T00:00:00.000Z` : `${v}T23:59:59.999Z`;
    });

const optionalText = z.string().trim().max(150).optional();

export const searchEventsSchema = z
  .object({
    name: optionalText,
    venue: optionalText,
    category: eventFields.category.optional(),
    from: dateBound('start').optional(),
    to: dateBound('end').optional(),
    minPrice: z.coerce.number('must be a number').nonnegative('must not be negative').optional(),
    maxPrice: z.coerce.number('must be a number').nonnegative('must not be negative').optional(),
  })
  .refine((q) => q.minPrice === undefined || q.maxPrice === undefined || q.minPrice <= q.maxPrice, {
    message: 'minPrice must not be greater than maxPrice',
  })
  .refine((q) => !q.from || !q.to || q.from <= q.to, {
    message: 'from must not be after to',
  });

export type EventSearchQuery = z.infer<typeof searchEventsSchema>;
