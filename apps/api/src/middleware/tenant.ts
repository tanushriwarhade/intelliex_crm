import { Request, Response, NextFunction } from 'express';
import { DataStore } from '../services/store';

export function tenantGuard(req: Request, res: Response, next: NextFunction) {
  const tenantId = req.user?.tenantId || (req.headers['x-tenant-id'] as string);

  if (!tenantId) {
    return res.status(403).json({
      success: false,
      message: 'Tenant context resolution failed. Unauthorized cross-tenant access prohibited.',
    });
  }

  const store = DataStore.getInstance();
  const tenant = store.tenants.find((t) => t.id === tenantId && t.isActive);

  if (!tenant) {
    return res.status(403).json({
      success: false,
      message: 'Specified tenant does not exist or has been suspended.',
    });
  }

  req.tenantId = tenantId;
  next();
}
