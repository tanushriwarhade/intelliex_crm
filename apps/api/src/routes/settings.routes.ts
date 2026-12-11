import { Router, Request, Response } from 'express';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

router.get('/', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const business = store.businesses.find((b) => b.tenantId === tenantId);
  const settings = store.settings.find((s) => s.tenantId === tenantId);

  return res.json({
    success: true,
    data: {
      business,
      settings,
    },
  });
});

router.put('/', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const business = store.businesses.find((b) => b.tenantId === tenantId);
  const settings = store.settings.find((s) => s.tenantId === tenantId);

  if (req.body.business && business) {
    Object.assign(business, req.body.business, { updatedAt: new Date() });
  }

  if (req.body.settings && settings) {
    Object.assign(settings, req.body.settings, { updatedAt: new Date() });
  }

  return res.json({
    success: true,
    message: 'Settings updated successfully',
    data: { business, settings },
  });
});

export default router;
