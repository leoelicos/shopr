import { compare, hash } from 'bcryptjs';

const BCRYPT_ROUNDS = 12;

export const hashPassword = (plain: string): Promise<string> => hash(plain, BCRYPT_ROUNDS);
export const verifyPassword = (plain: string, digest: string): Promise<boolean> => compare(plain, digest);
