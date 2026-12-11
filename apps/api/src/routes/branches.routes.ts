import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

router.get('/', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const branches = store.branches.filter((b) => b.tenantId === tenantId && b.isActive);
  return res.json({ success: true, count: branches.length, data: branches });
});

router.post('/', (req: Request, res: Response) => {
  const schema = z.object({
    name: z.string().min(2),
    code: z.string().min(2),
    phone: z.string().optional(),
    email: z.string().email().optional().or(z.literal('')),
    address: z.string().min(3),
    city: z.string().default('Mumbai'),
    state: z.string().default('Maharashtra'),
    pincode: z.string().default('400001'),
    gstin: z.string().optional(),
    invoicePrefix: z.string().default('INV'),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;
    const businessId = store.businesses.find((b) => b.tenantId === tenantId)?.id || 'biz-cuid-001';

    const newBranch = {
      id: `branch-${Date.now()}`,
      tenantId,
      businessId,
      name: data.name,
      code: data.code.toUpperCase(),
      phone: data.phone || null,
      email: data.email || null,
      address: data.address,
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      gstin: data.gstin || null,
      invoicePrefix: data.invoicePrefix.toUpperCase(),
      isMainBranch: false,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.branches.push(newBranch);
    return res.status(201).json({ success: true, message: 'New branch created!', data: newBranch });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
