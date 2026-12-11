import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

router.get('/summary', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;

  const invoices = store.salesInvoices.filter((i) => i.tenantId === tenantId);
  const expenses = store.expenses.filter((e) => e.tenantId === tenantId);
  const purchases = store.purchases.filter((p) => p.tenantId === tenantId);

  const totalSalesRevenue = invoices.reduce((acc, i) => acc + Number(i.grandTotal || 0), 0);
  const totalCollections = invoices.reduce((acc, i) => acc + Number(i.paidAmount || 0), 0);
  const totalCustomerOutstanding = invoices.reduce((acc, i) => acc + Number(i.dueAmount || 0), 0);
  const totalExpenses = expenses.reduce((acc, e) => acc + Number(e.amount || 0), 0);
  const totalPurchasesCost = purchases.reduce((acc, p) => acc + Number(p.grandTotal || 0), 0);

  // GST collections
  const totalCgst = invoices.reduce((acc, i) => acc + Number(i.cgstAmount || 0), 0);
  const totalSgst = invoices.reduce((acc, i) => acc + Number(i.sgstAmount || 0), 0);
  const totalIgst = invoices.reduce((acc, i) => acc + Number(i.igstAmount || 0), 0);
  const totalGstLiability = totalCgst + totalSgst + totalIgst;

  // Approximate net profit
  const grossProfit = totalSalesRevenue * 0.15; // standard jewellery retail markup on metal + making charges
  const netProfit = grossProfit - totalExpenses;

  return res.json({
    success: true,
    data: {
      totalSalesRevenue,
      totalCollections,
      totalCustomerOutstanding,
      totalExpenses,
      totalPurchasesCost,
      taxSummary: {
        cgst: totalCgst,
        sgst: totalSgst,
        igst: totalIgst,
        totalGstLiability,
      },
      pnl: {
        estimatedGrossProfit: Math.round(grossProfit),
        operatingExpenses: totalExpenses,
        netProfit: Math.round(netProfit),
      },
      cashBook: {
        cashInHand: 45000,
        bankBalance: 1250000,
        todayCollections: totalCollections,
      },
    },
  });
});

router.get('/expenses', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const expenses = store.expenses.filter((e) => e.tenantId === tenantId);
  return res.json({ success: true, count: expenses.length, data: expenses });
});

router.post('/expenses', (req: Request, res: Response) => {
  const schema = z.object({
    category: z.string(),
    title: z.string().min(2),
    amount: z.number().positive(),
    paymentMethod: z.string().default('CASH'),
    paidTo: z.string().optional(),
    description: z.string().optional(),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;
    const branchId = store.branches.find((b) => b.tenantId === tenantId)?.id || 'branch-bandra-001';

    const newExpense = {
      id: `exp-${Date.now()}`,
      tenantId,
      branchId,
      category: data.category,
      title: data.title,
      description: data.description || '',
      amount: data.amount,
      paymentMethod: data.paymentMethod,
      paidTo: data.paidTo || 'Vendor',
      paidBy: req.user?.fullName || 'Manager',
      expenseDate: new Date(),
      createdAt: new Date(),
    };

    store.expenses.unshift(newExpense);
    return res.status(201).json({ success: true, message: 'Store expense logged', data: newExpense });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
