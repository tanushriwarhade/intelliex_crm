import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

const customOrderSchema = z.object({
  customerId: z.string(),
  title: z.string().min(2),
  description: z.string().optional(),
  referenceImage: z.string().optional(),
  metalType: z.string(),
  estimatedWeight: z.number().positive(),
  stoneDetails: z.string().optional(),
  estimatedPrice: z.number().positive(),
  advancePaid: z.number().min(0),
  dueDate: z.string().optional(),
  craftsmanId: z.string().optional(),
  notes: z.string().optional(),
});

router.get('/', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const orders = store.customOrders.filter((o) => o.tenantId === tenantId);

  const enriched = orders.map((o) => {
    const cust = store.customers.find((c) => c.id === o.customerId);
    const craftsman = store.users.find((u) => u.id === o.craftsmanId);

    return {
      ...o,
      customerName: cust?.fullName || 'Custom Buyer',
      customerPhone: cust?.mobileNumber || '',
      craftsmanName: craftsman?.fullName || 'Master Karigar',
    };
  });

  return res.json({ success: true, count: enriched.length, data: enriched });
});

router.post('/', (req: Request, res: Response) => {
  try {
    const data = customOrderSchema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;
    const branchId = store.branches.find((b) => b.tenantId === tenantId)?.id || 'branch-bandra-001';

    const orderNumber = `ORD-CUSTOM-${(store.customOrders.filter((o) => o.tenantId === tenantId).length + 1).toString().padStart(3, '0')}`;
    const balanceDue = Math.max(0, data.estimatedPrice - data.advancePaid);

    const newOrder = {
      id: `ord-${Date.now()}`,
      tenantId,
      branchId,
      customerId: data.customerId,
      craftsmanId: data.craftsmanId || null,
      orderNumber,
      title: data.title,
      description: data.description || '',
      referenceImage: data.referenceImage || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=400&q=80',
      metalType: data.metalType,
      estimatedWeight: data.estimatedWeight,
      actualWeight: null,
      stoneDetails: data.stoneDetails || '',
      estimatedPrice: data.estimatedPrice,
      finalPrice: data.estimatedPrice,
      advancePaid: data.advancePaid,
      balanceDue,
      status: 'ENQUIRY',
      orderDate: new Date(),
      dueDate: data.dueDate ? new Date(data.dueDate) : new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      notes: data.notes || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.customOrders.unshift(newOrder);

    return res.status(201).json({
      success: true,
      message: `Custom order ${orderNumber} created!`,
      data: newOrder,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

router.put('/:id', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const order = store.customOrders.find((o) => o.id === req.params.id && o.tenantId === tenantId);

  if (!order) return res.status(404).json({ success: false, message: 'Custom order not found' });

  Object.assign(order, req.body, { updatedAt: new Date() });

  return res.json({ success: true, message: 'Custom order updated', data: order });
});

export default router;
