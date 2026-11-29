import type { TypedDocumentString } from '../gql/graphql';

export const CSRF_HEADER = 'x-shopr-csrf';

export class GraphQLRequestError extends Error {
  readonly code: string | undefined;
  readonly fields: Record<string, string>;

  constructor(message: string, code?: string, fields: Record<string, string> = {}) {
    super(message);
    this.name = 'GraphQLRequestError';
    this.code = code;
    this.fields = fields;
  }
}

type GqlResponse<T> = {
  data?: T | null;
  errors?: Array<{ message: string; extensions?: { code?: string; fields?: Record<string, string> } }>;
};

/** Tiny typed GraphQL client: TypedDocumentString in, fully typed data out. */
export async function gql<TResult, TVariables>(
  document: TypedDocumentString<TResult, TVariables>,
  ...[variables]: TVariables extends Record<string, never> ? [] : [TVariables]
): Promise<TResult> {
  let res: Response;
  try {
    res = await fetch('/graphql', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {
        'content-type': 'application/json',
        accept: 'application/graphql-response+json, application/json',
        [CSRF_HEADER]: '1',
      },
      body: JSON.stringify({ query: document.toString(), variables }),
    });
  } catch {
    throw new GraphQLRequestError(
      'Can’t reach the shop right now. Check your connection and try again.',
      'NETWORK',
    );
  }

  const body = (await res.json().catch(() => ({}))) as GqlResponse<TResult>;
  const first = body.errors?.[0];
  if (first) {
    throw new GraphQLRequestError(first.message, first.extensions?.code, first.extensions?.fields ?? {});
  }
  if (!res.ok || body.data == null) {
    throw new GraphQLRequestError('Something went wrong. Please try again.', `HTTP_${res.status}`);
  }
  return body.data;
}
