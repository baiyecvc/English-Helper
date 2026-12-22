import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'crypto';
import { findUserByEmail, createUser } from './store.js';
import type { User } from '../types.js';

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

export function hashPassword(pw: string): string {
  return bcrypt.hashSync(pw, 10);
}

export function verifyPassword(pw: string, hash: string): boolean {
  return bcrypt.compareSync(pw, hash);
}

export function signToken(userId: string): string {
  return jwt.sign({ sub: userId }, JWT_SECRET, { expiresIn: '30d' });
}

export function verifyToken(token: string): string | null {
  try {
    const payload = jwt.verify(token, JWT_SECRET) as { sub: string };
    return payload.sub;
  } catch {
    return null;
  }
}

export async function register(
  email: string,
  password: string
): Promise<{ user: User; token: string }> {
  const existing = await findUserByEmail(email);
  if (existing) throw new Error('该邮箱已注册');
  const user: User = {
    id: randomUUID(),
    email: email.toLowerCase(),
    passwordHash: hashPassword(password),
    createdAt: Date.now(),
  };
  await createUser(user);
  return { user, token: signToken(user.id) };
}

export async function login(
  email: string,
  password: string
): Promise<{ user: User; token: string }> {
  const user = await findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    throw new Error('邮箱或密码错误');
  }
  return { user, token: signToken(user.id) };
}
