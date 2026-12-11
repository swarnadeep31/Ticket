import { z } from 'zod';
import { normalizeTicketCode } from '../services/ticketCode.js';

export const checkInSchema = z.object({
  code: z
    .string('is required')
    .transform((value, ctx) => {
      const code = normalizeTicketCode(value);
      if (!code) {
        ctx.addIssue({ code: 'custom', message: 'must look like STB-XXXX-XXXX' });
        return z.NEVER;
      }
      return code;
    }),
});
