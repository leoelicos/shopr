import { jwtVerify, SignJWT } from 'jose';
import { env } from './env.js';

const ISSUER = 'shopr';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_AGE_S = 60 * 60 * 24 * 7; // 7 days

const key = () => new TextEncoder().encode(env().SESSION_SECRET);
const isHttps = (request: Request) => new URL(request.url).protocol === 'https:';

/** `__Host-` prefix pins the cookie to this exact origin over HTTPS. */
export const cookieName = (request: Request) => (isHttps(request) ? '__Host-shopr_session' : 'shopr_session');

export async function signSession(userId: string): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(userId)
    .setIssuer(ISSUER)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_S}s`)
    .sign(key());
}

export function parseCookies(header: string | null): Map<string, string> {
  const out = new Map<string, string>();
  if (!header) return out;
  for (const part of header.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim();
    const v = part.slice(i + 1).trim();
    if (k) out.set(k, decodeURIComponent(v));
  }
  return out;
}

/** Returns the signed-in user id, or null for guests and bad/expired tokens. */
export async function readSession(request: Request): Promise<string | null> {
  const token = parseCookies(request.headers.get('cookie')).get(cookieName(request));
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { issuer: ISSUER, algorithms: ['HS256'] });
    // Only UUID subjects are valid user ids (older sessions held MongoDB ObjectIds).
    return typeof payload.sub === 'string' && UUID.test(payload.sub) ? payload.sub : null;
  } catch {
    return null;
  }
}

function serialize(request: Request, value: string, maxAge: number): string {
  const parts = [
    `${cookieName(request)}=${encodeURIComponent(value)}`,
    'Path=/',
    'HttpOnly',
    'SameSite=Lax',
    `Max-Age=${maxAge}`,
  ];
  if (isHttps(request)) parts.push('Secure');
  return parts.join('; ');
}

export async function sessionCookie(request: Request, userId: string): Promise<string> {
  return serialize(request, await signSession(userId), MAX_AGE_S);
}

export const clearSessionCookie = (request: Request): string => serialize(request, '', 0);
