import { Router, Request, Response } from 'express';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

router.get('/', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const notifs = store.notifications.filter((n) => n.tenantId === tenantId);

  return res.json({ success: true, count: notifs.length, data: notifs });
});

router.put('/:id/read', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const notif = store.notifications.find((n) => n.id === req.params.id && n.tenantId === tenantId);

  if (notif) {
    notif.isRead = true;
  }

  return res.json({ success: true, message: 'Notification marked as read' });
});

export default router;
