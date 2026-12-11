import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { calculateJewelleryItem, MakingChargeType, formatINR } from '@intelliex/shared';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

// 1. Live POS Line Item Calculation Endpoint
router.post('/calculate', (req: Request, res: Response) => {
  const schema = z.object({
    grossWeight: z.number().or(z.string()),
    stoneWeight: z.number().or(z.string()).default(0),
    metalRatePerGram: z.number().or(z.string()),
    makingChargeType: z.enum(['PER_GRAM', 'PERCENTAGE', 'FLAT']).default('PER_GRAM'),
    makingChargeValue: z.number().or(z.string()).default(450),
    wastagePercent: z.number().or(z.string()).default(3),
    stoneCharges: z.number().or(z.string()).default(0),
    discountAmount: z.number().or(z.string()).default(0),
    isInterState: z.boolean().default(false),
  });

  try {
    const data = schema.parse(req.body);
    const result = calculateJewelleryItem({
      grossWeight: data.grossWeight,
      stoneWeight: data.stoneWeight,
      metalRatePerGram: data.metalRatePerGram,
      makingChargeType: data.makingChargeType as MakingChargeType,
      makingChargeValue: data.makingChargeValue,
      wastagePercent: data.wastagePercent,
      stoneCharges: data.stoneCharges,
      discountAmount: data.discountAmount,
      isInterState: data.isInterState,
    });

    return res.json({ success: true, data: result });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

// 2. List Sales Invoices
router.get('/invoices', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const { query, customerId, branchId } = req.query;

  let invoices = store.salesInvoices.filter((i) => i.tenantId === tenantId);

  if (query) {
    const q = String(query).toLowerCase();
    invoices = invoices.filter(
      (i) =>
        i.invoiceNumber.toLowerCase().includes(q) ||
        i.customerName.toLowerCase().includes(q) ||
        i.customerPhone.includes(q)
    );
  }

  if (customerId) {
    invoices = invoices.filter((i) => i.customerId === customerId);
  }

  if (branchId) {
    invoices = invoices.filter((i) => i.branchId === branchId);
  }

  return res.json({ success: true, count: invoices.length, data: invoices });
});

// 3. Single Invoice details
router.get('/invoices/:id', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const invoice = store.salesInvoices.find((i) => (i.id === req.params.id || i.invoiceNumber === req.params.id) && i.tenantId === tenantId);

  if (!invoice) {
    return res.status(404).json({ success: false, message: 'Invoice not found' });
  }

  const business = store.businesses.find((b) => b.tenantId === tenantId);
  const branch = store.branches.find((b) => b.id === invoice.branchId);

  return res.json({
    success: true,
    data: {
      ...invoice,
      business,
      branch,
    },
  });
});

// 4. Create Complete POS Sales Invoice
router.post('/invoices', (req: Request, res: Response) => {
  const schema = z.object({
    branchId: z.string().optional(),
    customerId: z.string().optional(),
    customerName: z.string().min(2),
    customerPhone: z.string().min(10),
    customerAddress: z.string().optional(),
    customerGstin: z.string().optional(),
    isInterState: z.boolean().default(false),
    oldGoldExchangeValue: z.number().default(0),
    items: z.array(
      z.object({
        productId: z.string().optional(),
        productName: z.string(),
        sku: z.string(),
        metalType: z.string(),
        purityKarat: z.number(),
        huid: z.string().optional(),
        grossWeight: z.number(),
        stoneWeight: z.number().default(0),
        netWeight: z.number(),
        metalRateSnapshot: z.number(),
        makingChargeType: z.enum(['PER_GRAM', 'PERCENTAGE', 'FLAT']).default('PER_GRAM'),
        makingChargeRate: z.number().default(450),
        wastagePercent: z.number().default(3),
        stoneCharges: z.number().default(0),
        discountAmount: z.number().default(0),
      })
    ).min(1),
    payments: z.array(
      z.object({
        paymentMethod: z.string(),
        amount: z.number().positive(),
        transactionRef: z.string().optional(),
        bankName: z.string().optional(),
      })
    ).min(1),
    notes: z.string().optional(),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;
    const branchId = data.branchId || store.branches.find((b) => b.tenantId === tenantId)?.id || 'branch-bandra-001';
    const branch = store.branches.find((b) => b.id === branchId);

    const invoiceId = `inv-${Date.now()}`;
    const invoicePrefix = branch?.invoicePrefix || 'INV';
    const invoiceNumber = `${invoicePrefix}-${new Date().getFullYear()}-${(store.salesInvoices.filter((i) => i.tenantId === tenantId).length + 1).toString().padStart(3, '0')}`;

    let totalGrossWeight = 0;
    let totalNetWeight = 0;
    let subTotalTaxable = 0;
    let discountTotal = 0;
    let cgstAmount = 0;
    let sgstAmount = 0;
    let igstAmount = 0;

    const computedItems: any[] = [];

    // Calculate each item using standard decimal jewellery engine
    for (const item of data.items) {
      const calc = calculateJewelleryItem({
        grossWeight: item.grossWeight,
        stoneWeight: item.stoneWeight,
        metalRatePerGram: item.metalRateSnapshot,
        makingChargeType: item.makingChargeType as MakingChargeType,
        makingChargeValue: item.makingChargeRate,
        wastagePercent: item.wastagePercent,
        stoneCharges: item.stoneCharges,
        discountAmount: item.discountAmount,
        isInterState: data.isInterState,
      });

      totalGrossWeight += Number(calc.grossWeight);
      totalNetWeight += Number(calc.netWeight);
      subTotalTaxable += Number(calc.taxableValue);
      discountTotal += Number(calc.discountAmount);
      cgstAmount += Number(calc.cgstAmount);
      sgstAmount += Number(calc.sgstAmount);
      igstAmount += Number(calc.igstAmount);

      const computedItem = {
        id: `item-${Date.now()}-${Math.random().toString().slice(2, 6)}`,
        productId: item.productId || null,
        productName: item.productName,
        sku: item.sku,
        metalType: item.metalType,
        purityKarat: item.purityKarat,
        huid: item.huid || 'HALLMARKED',
        grossWeight: Number(calc.grossWeight),
        stoneWeight: Number(calc.stoneWeight),
        netWeight: Number(calc.netWeight),
        metalRateSnapshot: Number(calc.metalRatePerGram),
        metalValue: Number(calc.metalValue),
        makingChargeType: calc.makingChargeType,
        makingChargeRate: Number(calc.makingChargeValue),
        makingChargesTotal: Number(calc.makingChargesTotal),
        wastagePercent: Number(calc.wastagePercent),
        wastageValue: Number(calc.wastageValue),
        stoneCharges: Number(calc.stoneCharges),
        discountAmount: Number(calc.discountAmount),
        taxableAmount: Number(calc.taxableValue),
        gstRate: Number(calc.gstRate),
        cgstAmount: Number(calc.cgstAmount),
        sgstAmount: Number(calc.sgstAmount),
        igstAmount: Number(calc.igstAmount),
        totalAmount: Number(calc.finalTotal),
      };

      computedItems.push(computedItem);

      // Decrement inventory if product ID is linked
      if (item.productId) {
        const inv = store.inventories.find((i) => i.productId === item.productId && i.branchId === branchId);
        if (inv && inv.quantity > 0) {
          inv.quantity -= 1;
        }

        // Record stock movement
        store.stockMovements.unshift({
          id: `mov-${Date.now()}-${item.sku}`,
          tenantId,
          branchId,
          productId: item.productId,
          movementType: 'SALE',
          quantity: -1,
          grossWeight: Number(calc.grossWeight),
          netWeight: Number(calc.netWeight),
          referenceNo: invoiceNumber,
          reason: `POS Invoice ${invoiceNumber}`,
          performedBy: req.user?.fullName || 'Sales Executive',
          createdAt: new Date(),
        });
      }
    }

    const totalTaxAmount = cgstAmount + sgstAmount + igstAmount;
    const rawTotal = subTotalTaxable + totalTaxAmount;
    const roundedGrandTotal = Math.round(rawTotal);
    const roundOff = Number((roundedGrandTotal - rawTotal).toFixed(2));
    const netPayable = Math.max(0, roundedGrandTotal - data.oldGoldExchangeValue);

    const computedPayments = data.payments.map((p) => ({
      id: `pay-${Date.now()}-${Math.random().toString().slice(2, 6)}`,
      tenantId,
      paymentMethod: p.paymentMethod,
      amount: p.amount,
      transactionRef: p.transactionRef || `TXN-${Date.now().toString().slice(-6)}`,
      bankName: p.bankName || null,
      receivedBy: req.user?.fullName || 'Sales Executive',
      paymentDate: new Date(),
    }));

    const totalPaid = computedPayments.reduce((acc, p) => acc + p.amount, 0);
    const dueAmount = Math.max(0, netPayable - totalPaid);
    const paymentStatus = dueAmount === 0 ? 'PAID' : totalPaid > 0 ? 'PARTIALLY_PAID' : 'PENDING';

    const newInvoice = {
      id: invoiceId,
      tenantId,
      branchId,
      customerId: data.customerId || null,
      salespersonId: req.user?.id || null,
      invoiceNumber,
      invoiceDate: new Date(),
      status: 'ISSUED',
      isInterState: data.isInterState,
      customerName: data.customerName,
      customerPhone: data.customerPhone,
      customerAddress: data.customerAddress || 'Mumbai, Maharashtra',
      customerGstin: data.customerGstin || null,
      totalGrossWeight: Number(totalGrossWeight.toFixed(3)),
      totalNetWeight: Number(totalNetWeight.toFixed(3)),
      subTotalTaxable: Number(subTotalTaxable.toFixed(2)),
      discountTotal: Number(discountTotal.toFixed(2)),
      cgstAmount: Number(cgstAmount.toFixed(2)),
      sgstAmount: Number(sgstAmount.toFixed(2)),
      igstAmount: Number(igstAmount.toFixed(2)),
      totalTaxAmount: Number(totalTaxAmount.toFixed(2)),
      roundOff,
      grandTotal: roundedGrandTotal,
      oldGoldExchangeValue: data.oldGoldExchangeValue,
      netPayable,
      paidAmount: totalPaid,
      dueAmount,
      paymentStatus,
      notes: data.notes || '',
      items: computedItems,
      payments: computedPayments,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.salesInvoices.unshift(newInvoice);

    // Update customer spend & loyalty points
    if (data.customerId) {
      const cust = store.customers.find((c) => c.id === data.customerId);
      if (cust) {
        cust.totalPurchases = Number(cust.totalPurchases || 0) + roundedGrandTotal;
        cust.totalOutstanding = Number(cust.totalOutstanding || 0) + dueAmount;
      }

      const loyalty = store.loyaltyAccounts.find((l) => l.customerId === data.customerId);
      if (loyalty) {
        const earnedPoints = Math.floor(roundedGrandTotal / 100);
        loyalty.pointsBalance += earnedPoints;
        loyalty.lifetimeEarned += earnedPoints;
      }
    }

    return res.status(201).json({
      success: true,
      message: `Tax Invoice ${invoiceNumber} issued successfully!`,
      data: newInvoice,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
