import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

const repairSchema = z.object({
  customerId: z.string(),
  itemDescription: z.string().min(2),
  metalType: z.string(),
  weightReceived: z.number().positive(),
  problemSummary: z.string().min(3),
  beforePhotoUrl: z.string().optional(),
  estimatedCharge: z.number().min(0),
  advancePaid: z.number().default(0),
  promisedDate: z.string().optional(),
  craftsmanId: z.string().optional(),
  notes: z.string().optional(),
});

// List all repair jobs
router.get('/', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const { status, customerId } = req.query;

  let repairs = store.repairJobs.filter((r) => r.tenantId === tenantId);

  if (status) {
    repairs = repairs.filter((r) => r.status === status);
  }

  if (customerId) {
    repairs = repairs.filter((r) => r.customerId === customerId);
  }

  const enriched = repairs.map((r) => {
    const cust = store.customers.find((c) => c.id === r.customerId);
    const craftsman = store.users.find((u) => u.id === r.craftsmanId);

    return {
      ...r,
      customerName: cust?.fullName || 'Walk-in Customer',
      customerPhone: cust?.mobileNumber || '',
      craftsmanName: craftsman?.fullName || 'Unassigned Karigar',
    };
  });

  return res.json({ success: true, count: enriched.length, data: enriched });
});

// Create new repair ticket
router.post('/', (req: Request, res: Response) => {
  try {
    const data = repairSchema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;
    const branchId = store.branches.find((b) => b.tenantId === tenantId)?.id || 'branch-bandra-001';

    const ticketNo = `REP-${new Date().getFullYear()}-${(store.repairJobs.filter((r) => r.tenantId === tenantId).length + 1).toString().padStart(3, '0')}`;
    const balanceDue = Math.max(0, data.estimatedCharge - data.advancePaid);

    const newRepair = {
      id: `rep-${Date.now()}`,
      tenantId,
      branchId,
      customerId: data.customerId,
      craftsmanId: data.craftsmanId || null,
      jobTicketNo: ticketNo,
      itemDescription: data.itemDescription,
      metalType: data.metalType,
      weightReceived: data.weightReceived,
      finalWeight: null,
      problemSummary: data.problemSummary,
      beforePhotoUrl: data.beforePhotoUrl || 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=300&q=80',
      afterPhotoUrl: null,
      estimatedCharge: data.estimatedCharge,
      materialCharges: 0,
      labourCharges: data.estimatedCharge,
      finalTotal: data.estimatedCharge,
      advancePaid: data.advancePaid,
      balanceDue,
      status: 'RECEIVED',
      receivedDate: new Date(),
      promisedDate: data.promisedDate ? new Date(data.promisedDate) : new Date(Date.now() + 4 * 24 * 60 * 60 * 1000),
      notes: data.notes || '',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.repairJobs.unshift(newRepair);

    return res.status(201).json({
      success: true,
      message: `Repair job ticket ${ticketNo} generated successfully!`,
      data: newRepair,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

// Update status / complete repair
router.put('/:id/status', (req: Request, res: Response) => {
  const schema = z.object({
    status: z.enum(['RECEIVED', 'INSPECTION', 'IN_PROGRESS', 'WAITING_FOR_MATERIAL', 'QUALITY_CHECK', 'READY_FOR_DELIVERY', 'DELIVERED', 'CANCELLED']),
    finalWeight: z.number().optional(),
    afterPhotoUrl: z.string().optional(),
    materialCharges: z.number().optional(),
    labourCharges: z.number().optional(),
    notes: z.string().optional(),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;
    const repair = store.repairJobs.find((r) => r.id === req.params.id && r.tenantId === tenantId);

    if (!repair) return res.status(404).json({ success: false, message: 'Repair job not found' });

    repair.status = data.status;
    if (data.finalWeight !== undefined) repair.finalWeight = data.finalWeight;
    if (data.afterPhotoUrl) repair.afterPhotoUrl = data.afterPhotoUrl;
    if (data.materialCharges !== undefined) repair.materialCharges = data.materialCharges;
    if (data.labourCharges !== undefined) repair.labourCharges = data.labourCharges;

    repair.finalTotal = (repair.materialCharges || 0) + (repair.labourCharges || 0) || repair.estimatedCharge;
    repair.balanceDue = Math.max(0, repair.finalTotal - (repair.advancePaid || 0));

    if (data.status === 'DELIVERED') {
      repair.deliveredDate = new Date();
      repair.balanceDue = 0; // Settled upon delivery
    }

    repair.updatedAt = new Date();

    return res.json({
      success: true,
      message: `Repair status updated to ${data.status}!`,
      data: repair,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
