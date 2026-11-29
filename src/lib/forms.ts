import type { z } from 'zod';
import { fieldErrors } from '../../shared/validation';
import { GraphQLRequestError } from './graphql';

export type FormState = {
  errors: Record<string, string>;
  values: Record<string, string>;
  /** Bumps on every failed submit so the error summary can take focus. */
  attempt: number;
};

export const initialForm: FormState = { errors: {}, values: {}, attempt: 0 };

export const formValues = (data: FormData, keys: string[]): Record<string, string> =>
  Object.fromEntries(keys.map((k) => [k, String(data.get(k) ?? '')]));

/** Client-side check with the same zod schema the API uses. */
export function validate<T extends z.ZodType>(schema: T, values: unknown) {
  const result = schema.safeParse(values);
  return result.success ? { data: result.data as z.infer<T> } : { errors: fieldErrors(result.error) };
}

/** Map an API error onto form fields (or a form-level message). */
export function serverErrors(error: unknown): Record<string, string> {
  if (error instanceof GraphQLRequestError && Object.keys(error.fields).length > 0) return error.fields;
  return { form: error instanceof Error ? error.message : 'Something went wrong. Please try again.' };
}
