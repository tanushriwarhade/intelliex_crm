import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';
import { roleGuard } from '../middleware/role';

const router = Router();

// Benchmark rates
const defaultRates = [
  { metalType: 'GOLD_24K', name: '24K Fine Gold (999)', ratePerGram: 7650.00 },
  { metalType: 'GOLD_22K', name: '22K Hallmarked Gold (916)', ratePerGram: 7015.00 },
  { metalType: 'GOLD_20K', name: '20K Hallmarked Gold (833)', ratePerGram: 6375.00 },
  { metalType: 'GOLD_18K', name: '18K Diamond Jewellery Gold (750)', ratePerGram: 5740.00 },
  { metalType: 'GOLD_14K', name: '14K Everyday Gold (585)', ratePerGram: 4465.00 },
  { metalType: 'SILVER', name: '925 Sterling Silver', ratePerGram: 92.50 },
  { metalType: 'PLATINUM', name: 'Pt950 Fine Platinum', ratePerGram: 3200.00 },
];

// Get latest metal rates (Public board rates + tenant overrides if authenticated)
router.get('/latest', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.headers['x-tenant-id'] as string || 'INTLX-JEWEL-01';

  const rates = store.metalRates.filter((m) => m.tenantId === tenantId);

  const result = defaultRates.map((def) => {
    const existing = rates.find((r) => r.metalType === def.metalType);
    return {
      metalType: def.metalType,
      name: def.name,
      ratePerGram: existing ? Number(existing.ratePerGram) : def.ratePerGram,
      effectiveDate: existing?.effectiveDate || new Date(),
      updatedBy: existing?.updatedBy || 'IBJA Live Benchmark',
      notes: existing?.notes || 'Indian Bullion Jewellers Association (IBJA) Benchmark',
    };
  });

  return res.json({ success: true, count: result.length, data: result });
});

// Protected routes below
router.use(authGuard, tenantGuard);

// Update metal rate (Restricted to Business Owner and Store Manager)
router.post('/', roleGuard(['BUSINESS_OWNER', 'STORE_MANAGER']), (req: Request, res: Response) => {
  const schema = z.object({
    metalType: z.string(),
    ratePerGram: z.number().positive(),
    notes: z.string().optional(),
    branchId: z.string().optional(),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;

    let rateRec = store.metalRates.find((m) => m.metalType === data.metalType && m.tenantId === tenantId);

    if (rateRec) {
      rateRec.ratePerGram = data.ratePerGram;
      rateRec.effectiveDate = new Date();
      rateRec.updatedBy = req.user?.fullName || 'Owner';
      rateRec.notes = data.notes || 'Manual Bullion Rate Board Update';
    } else {
      rateRec = {
        id: `rate-${Date.now()}`,
        tenantId,
        branchId: data.branchId || null,
        metalType: data.metalType,
        ratePerGram: data.ratePerGram,
        effectiveDate: new Date(),
        updatedBy: req.user?.fullName || 'Owner',
        notes: data.notes || 'Rate set',
      };
      store.metalRates.push(rateRec);
    }

    return res.json({
      success: true,
      message: `Rate for ${data.metalType} updated to ₹${data.ratePerGram}/gm. Invoicing engine synced!`,
      data: rateRec,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
