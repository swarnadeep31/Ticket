import { z } from 'zod';
import { MAX_TOP_UP } from '../services/walletService.js';

const hasAtMostTwoDecimals = (value: number) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6;

export const topUpSchema = z.object({
  amount: z
    .number('must be a number')
    .positive('must be more than zero')
    .max(MAX_TOP_UP, `must be at most ${MAX_TOP_UP} per top-up`)
    .refine(hasAtMostTwoDecimals, { message: 'must have at most two decimal places' }),
});
