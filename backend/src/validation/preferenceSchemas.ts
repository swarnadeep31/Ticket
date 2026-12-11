import { z } from 'zod';
import { EVENT_CATEGORIES } from '../repositories/eventRepository.js';

const categoryList = z
  .array(z.enum(EVENT_CATEGORIES, `must be one of: ${EVENT_CATEGORIES.join(', ')}`), 'must be a list of categories')
  .transform((list) => [...new Set(list)]);

export const preferencesSchema = z
  .object({
    likes: categoryList.default([]),
    dislikes: categoryList.default([]),
  })
  .refine((p) => !p.likes.some((c) => p.dislikes.includes(c)), {
    message: 'A category cannot be both liked and disliked',
  });
