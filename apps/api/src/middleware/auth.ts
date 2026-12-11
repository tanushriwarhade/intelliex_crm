import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { DataStore } from '../services/store';

const JWT_SECRET = process.env.JWT_SECRET || 'intelliex_super_secure_jwt_secret_key_2026_production_grade';

export interface AuthenticatedUser {
  id: string;
  tenantId: string;
  branchId?: string;
  email: string;
  fullName: string;
  roleType: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      tenantId?: string;
    }
  }
}

export function authGuard(req: Request, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. Missing or invalid Authorization header.',
    });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as AuthenticatedUser;
    req.user = decoded;
    req.tenantId = decoded.tenantId;
    next();
  } catch (err: any) {
    return res.status(401).json({
      success: false,
      message: 'Invalid, expired or revoked authentication token.',
      error: err.message,
    });
  }
}
