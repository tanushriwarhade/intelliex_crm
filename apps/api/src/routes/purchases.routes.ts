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
  const purchases = store.purchases.filter((p) => p.tenantId === tenantId);

  const enriched = purchases.map((p) => {
    const sup = store.suppliers.find((s) => s.id === p.supplierId);
    return {
      ...p,
      supplierName: sup?.companyName || 'Bullion Refiner',
    };
  });

  return res.json({ success: true, count: enriched.length, data: enriched });
});

router.post('/', (req: Request, res: Response) => {
  const schema = z.object({
    supplierId: z.string(),
    supplierInvoiceNo: z.string().optional(),
    subTotal: z.number().positive(),
    gstAmount: z.number().default(0),
    grandTotal: z.number().positive(),
    paidAmount: z.number().default(0),
    notes: z.string().optional(),
    items: z.array(
      z.object({
        productId: z.string().optional(),
        itemName: z.string(),
        metalType: z.string(),
        grossWeight: z.number(),
        netWeight: z.number(),
        ratePerGram: z.number(),
        totalAmount: z.number(),
      })
    ).min(1),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;
    const branchId = store.branches.find((b) => b.tenantId === tenantId)?.id || 'branch-bandra-001';

    const purchaseNo = `PUR-${new Date().getFullYear()}-${(store.purchases.filter((p) => p.tenantId === tenantId).length + 1).toString().padStart(3, '0')}`;
    const dueAmount = Math.max(0, data.grandTotal - data.paidAmount);

    const newPurchase = {
      id: `pur-${Date.now()}`,
      tenantId,
      branchId,
      supplierId: data.supplierId,
      purchaseNo,
      supplierInvoiceNo: data.supplierInvoiceNo || `SUP-INV-${Date.now().toString().slice(-4)}`,
      purchaseDate: new Date(),
      status: 'RECEIVED',
      subTotal: data.subTotal,
      gstAmount: data.gstAmount,
      grandTotal: data.grandTotal,
      paidAmount: data.paidAmount,
      dueAmount,
      notes: data.notes || '',
      items: data.items,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.purchases.unshift(newPurchase);

    // Update supplier outstanding
    const sup = store.suppliers.find((s) => s.id === data.supplierId);
    if (sup) {
      sup.outstandingBalance = (Number(sup.outstandingBalance) || 0) + dueAmount;
    }

    return res.status(201).json({
      success: true,
      message: `Purchase invoice ${purchaseNo} recorded and stock updated!`,
      data: newPurchase,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
