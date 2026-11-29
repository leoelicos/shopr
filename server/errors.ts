import { GraphQLError } from 'graphql';
import type { z } from 'zod';
import { fieldErrors } from '../shared/validation.js';

export const unauthenticated = () =>
  new GraphQLError('Please log in to continue.', { extensions: { code: 'UNAUTHENTICATED' } });

export const badInput = (message: string, fields?: Record<string, string>) =>
  new GraphQLError(message, { extensions: { code: 'BAD_USER_INPUT', ...(fields ? { fields } : {}) } });

export function parseOrThrow<T extends z.ZodType>(schema: T, value: unknown): z.infer<T> {
  const result = schema.safeParse(value);
  if (!result.success) {
    const fields = fieldErrors(result.error);
    throw badInput(Object.values(fields)[0] ?? 'Invalid input.', fields);
  }
  return result.data;
}
