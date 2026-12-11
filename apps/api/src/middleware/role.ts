import { Request, Response, NextFunction } from 'express';

export function roleGuard(allowedRoles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required before checking permissions.',
      });
    }

    // SUPER_ADMIN and BUSINESS_OWNER always have full administrative access
    if (req.user.roleType === 'SUPER_ADMIN' || req.user.roleType === 'BUSINESS_OWNER') {
      return next();
    }

    if (!allowedRoles.includes(req.user.roleType)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. Role '${req.user.roleType}' lacks permissions for this action. Required: ${allowedRoles.join(', ')}`,
      });
    }

    next();
  };
}
