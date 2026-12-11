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
  const suppliers = store.suppliers.filter((s) => s.tenantId === tenantId && s.isActive);
  return res.json({ success: true, count: suppliers.length, data: suppliers });
});

router.post('/', (req: Request, res: Response) => {
  const schema = z.object({
    companyName: z.string().min(2),
    contactPerson: z.string().optional(),
    phone: z.string().min(10),
    email: z.string().email().optional().or(z.literal('')),
    gstin: z.string().optional(),
    city: z.string().default('Mumbai'),
    state: z.string().default('Maharashtra'),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;

    const code = `SUP-${(store.suppliers.filter((s) => s.tenantId === tenantId).length + 1).toString().padStart(3, '0')}`;
    const newSup = {
      id: `sup-${Date.now()}`,
      tenantId,
      code,
      companyName: data.companyName,
      contactPerson: data.contactPerson || null,
      phone: data.phone,
      email: data.email || null,
      gstin: data.gstin || null,
      city: data.city,
      state: data.state,
      outstandingBalance: 0.00,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.suppliers.push(newSup);
    return res.status(201).json({ success: true, message: 'Supplier registered', data: newSup });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
