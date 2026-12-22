import type { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../services/auth.js';

export interface AuthedRequest extends Request {
  userId?: string;
}

export function requireAuth(
  req: AuthedRequest,
  res: Response,
  next: NextFunction
): void {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    res.status(401).json({ error: '未登录' });
    return;
  }
  const userId = verifyToken(header.slice(7));
  if (!userId) {
    res.status(401).json({ error: '登录已过期' });
    return;
  }
  req.userId = userId;
  next();
}
