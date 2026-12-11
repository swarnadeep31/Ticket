import type { z } from 'zod';
import { ValidationError } from '../errors.js';

/** Parses `input` with `schema`, turning the first issue into a readable ValidationError. */
export function validate<S extends z.ZodType>(schema: S, input: unknown): z.infer<S> {
  const result = schema.safeParse(input);
  if (!result.success) {
    const issue = result.error.issues[0];
    const field = issue.path.join('.');
    throw new ValidationError(field ? `${field}: ${issue.message}` : issue.message);
  }
  return result.data;
}
