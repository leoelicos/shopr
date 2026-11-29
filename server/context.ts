export type Context = {
  request: Request;
  /** Signed-in user id, or null for guests. */
  userId: string | null;
  /** Queue a Set-Cookie header for the response. */
  setCookie: (cookie: string) => void;
  /** Origin used for Stripe redirect URLs. */
  origin: string;
};
