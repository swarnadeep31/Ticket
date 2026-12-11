import { z } from 'zod';

const positiveWholeNumber = z
  .number('must be a whole number')
  .int('must be a whole number')
  .min(1, 'must be at least 1');

export const bookTicketsSchema = z.object({ tickets: positiveWholeNumber });

export const addSeatsSchema = z.object({ seats: positiveWholeNumber.max(100_000) });
