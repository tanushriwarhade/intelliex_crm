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
  const accounts = store.loyaltyAccounts.filter((l) => l.tenantId === tenantId);

  const enriched = accounts.map((acc) => {
    const cust = store.customers.find((c) => c.id === acc.customerId);
    return {
      ...acc,
      customerName: cust?.fullName || 'Valued Member',
      customerPhone: cust?.mobileNumber || '',
      rupeeValue: acc.pointsBalance * 1.0, // ₹1 per point standard
    };
  });

  return res.json({ success: true, count: enriched.length, data: enriched });
});

router.post('/redeem', (req: Request, res: Response) => {
  const schema = z.object({
    customerId: z.string(),
    pointsToRedeem: z.number().int().positive(),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;

    const account = store.loyaltyAccounts.find((l) => l.customerId === data.customerId && l.tenantId === tenantId);
    if (!account) return res.status(404).json({ success: false, message: 'Loyalty account not found' });

    if (account.pointsBalance < data.pointsToRedeem) {
      return res.status(400).json({
        success: false,
        message: `Insufficient points balance. Available: ${account.pointsBalance}, requested: ${data.pointsToRedeem}`,
      });
    }

    account.pointsBalance -= data.pointsToRedeem;
    account.lifetimeRedeemed = (account.lifetimeRedeemed || 0) + data.pointsToRedeem;

    const discountRupees = data.pointsToRedeem * 1.0;

    return res.json({
      success: true,
      message: `Successfully redeemed ${data.pointsToRedeem} points (₹${discountRupees} discount applied)!`,
      data: {
        pointsRedeemed: data.pointsToRedeem,
        discountRupees,
        remainingPoints: account.pointsBalance,
      },
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
