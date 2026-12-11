import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

const customerSchema = z.object({
  fullName: z.string().min(2),
  mobileNumber: z.string().min(10),
  whatsAppNumber: z.string().optional(),
  email: z.string().email().optional().or(z.literal('')),
  dateOfBirth: z.string().optional().or(z.literal('')),
  anniversary: z.string().optional().or(z.literal('')),
  address: z.string().optional(),
  city: z.string().default('Mumbai'),
  state: z.string().default('Maharashtra'),
  pincode: z.string().default('400050'),
  gstin: z.string().optional(),
  category: z.string().default('RETAIL'),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

// List all customers with search & filter
router.get('/', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const { query, category } = req.query;

  let customers = store.customers.filter((c) => c.tenantId === tenantId && !c.isDeleted);

  if (query) {
    const q = String(query).toLowerCase();
    customers = customers.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.mobileNumber.includes(q) ||
        c.customerCode.toLowerCase().includes(q) ||
        (c.email && c.email.toLowerCase().includes(q))
    );
  }

  if (category) {
    customers = customers.filter((c) => c.category === category);
  }

  const enriched = customers.map((c) => {
    const loyalty = store.loyaltyAccounts.find((l) => l.customerId === c.id);
    const invoices = store.salesInvoices.filter((i) => i.customerId === c.id);
    const repairs = store.repairJobs.filter((r) => r.customerId === c.id);
    const customOrders = store.customOrders.filter((o) => o.customerId === c.id);

    return {
      ...c,
      loyaltyTier: loyalty?.tier || 'BRONZE',
      loyaltyPoints: loyalty?.pointsBalance || 0,
      totalInvoicesCount: invoices.length,
      totalRepairsCount: repairs.length,
      totalCustomOrdersCount: customOrders.length,
    };
  });

  return res.json({ success: true, count: enriched.length, data: enriched });
});

// Get single customer profile with timeline
router.get('/:id', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const customer = store.customers.find((c) => c.id === req.params.id && c.tenantId === tenantId);

  if (!customer) {
    return res.status(404).json({ success: false, message: 'Customer not found' });
  }

  const loyalty = store.loyaltyAccounts.find((l) => l.customerId === customer.id);
  const invoices = store.salesInvoices.filter((i) => i.customerId === customer.id);
  const repairs = store.repairJobs.filter((r) => r.customerId === customer.id);
  const customOrders = store.customOrders.filter((o) => o.customerId === customer.id);
  const messages = store.whatsappMessages.filter((m) => m.customerId === customer.id);

  return res.json({
    success: true,
    data: {
      ...customer,
      loyalty,
      invoices,
      repairs,
      customOrders,
      messages,
    },
  });
});

// Create new customer
router.post('/', (req: Request, res: Response) => {
  try {
    const data = customerSchema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;

    const customerId = `cust-${Date.now()}`;
    const customerCode = `CUST-${(store.customers.filter((c) => c.tenantId === tenantId).length + 1).toString().padStart(3, '0')}`;

    const newCustomer = {
      id: customerId,
      tenantId,
      customerCode,
      fullName: data.fullName,
      mobileNumber: data.mobileNumber,
      whatsAppNumber: data.whatsAppNumber || data.mobileNumber,
      email: data.email || null,
      dateOfBirth: data.dateOfBirth || null,
      anniversary: data.anniversary || null,
      address: data.address || '',
      city: data.city,
      state: data.state,
      pincode: data.pincode,
      gstin: data.gstin || null,
      category: data.category,
      notes: data.notes || '',
      tags: data.tags || ['New Customer'],
      totalPurchases: 0.00,
      totalOutstanding: 0.00,
      isActive: true,
      isDeleted: false,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.customers.unshift(newCustomer);

    // Auto-create loyalty account
    store.loyaltyAccounts.push({
      id: `loy-${Date.now()}`,
      tenantId,
      customerId,
      tier: 'BRONZE',
      pointsBalance: 100, // 100 welcome points
      lifetimeEarned: 100,
      lifetimeRedeemed: 0,
      createdAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: 'Customer profile registered successfully!',
      data: newCustomer,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

// Update customer
router.put('/:id', (req: Request, res: Response) => {
  try {
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;
    const customer = store.customers.find((c) => c.id === req.params.id && c.tenantId === tenantId);

    if (!customer) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    Object.assign(customer, req.body, { updatedAt: new Date() });

    return res.json({
      success: true,
      message: 'Customer profile updated successfully',
      data: customer,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

// Soft delete customer
router.delete('/:id', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const customer = store.customers.find((c) => c.id === req.params.id && c.tenantId === tenantId);

  if (!customer) {
    return res.status(404).json({ success: false, message: 'Customer not found' });
  }

  customer.isDeleted = true;
  customer.updatedAt = new Date();

  return res.json({ success: true, message: 'Customer record archived successfully' });
});

export default router;
