import { Router, Request, Response } from 'express';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

router.get('/sales', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const invoices = store.salesInvoices.filter((i) => i.tenantId === tenantId);

  const report = invoices.map((inv) => ({
    invoiceNumber: inv.invoiceNumber,
    date: inv.invoiceDate,
    customerName: inv.customerName,
    grossWeight: inv.totalGrossWeight,
    netWeight: inv.totalNetWeight,
    taxableAmount: inv.subTotalTaxable,
    totalTax: inv.totalTaxAmount,
    grandTotal: inv.grandTotal,
    paymentStatus: inv.paymentStatus,
  }));

  return res.json({ success: true, count: report.length, data: report });
});

router.get('/gst', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const invoices = store.salesInvoices.filter((i) => i.tenantId === tenantId);

  const gstReport = invoices.map((inv) => ({
    invoiceNumber: inv.invoiceNumber,
    date: inv.invoiceDate,
    customerGstin: inv.customerGstin || 'URP (Unregistered Person)',
    isInterState: inv.isInterState,
    taxableValue: inv.subTotalTaxable,
    cgstAmount: inv.cgstAmount,
    sgstAmount: inv.sgstAmount,
    igstAmount: inv.igstAmount,
    totalGst: inv.totalTaxAmount,
    invoiceTotal: inv.grandTotal,
  }));

  const totalTaxable = gstReport.reduce((acc, r) => acc + Number(r.taxableValue), 0);
  const totalCgst = gstReport.reduce((acc, r) => acc + Number(r.cgstAmount), 0);
  const totalSgst = gstReport.reduce((acc, r) => acc + Number(r.sgstAmount), 0);
  const totalIgst = gstReport.reduce((acc, r) => acc + Number(r.igstAmount), 0);
  const totalGst = totalCgst + totalSgst + totalIgst;

  return res.json({
    success: true,
    summary: { totalTaxable, totalCgst, totalSgst, totalIgst, totalGst },
    data: gstReport,
  });
});

// CSV Export endpoint
router.get('/export', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const { type } = req.query; // 'sales' | 'inventory' | 'customers'

  if (type === 'customers') {
    const customers = store.customers.filter((c) => c.tenantId === tenantId && !c.isDeleted);
    let csv = 'Customer Code,Full Name,Mobile Number,Email,Total Purchases,Total Outstanding\n';
    for (const c of customers) {
      csv += `"${c.customerCode}","${c.fullName}","${c.mobileNumber}","${c.email || ''}",${c.totalPurchases},${c.totalOutstanding}\n`;
    }
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="customers-report.csv"');
    return res.send(csv);
  }

  if (type === 'inventory') {
    const inventories = store.inventories.filter((i) => i.tenantId === tenantId);
    let csv = 'Product Name,SKU,Metal Type,Purity,Gross Wt (g),Net Wt (g),Quantity,Stock Value\n';
    for (const inv of inventories) {
      const p = store.products.find((prod) => prod.id === inv.productId);
      if (p) {
        csv += `"${p.name}","${p.sku}","${p.metalType}",${p.purityKarat},${p.grossWeight},${p.netWeight},${inv.quantity},${p.basePrice * inv.quantity}\n`;
      }
    }
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="inventory-report.csv"');
    return res.send(csv);
  }

  // Default sales export
  const invoices = store.salesInvoices.filter((i) => i.tenantId === tenantId);
  let csv = 'Invoice Number,Date,Customer Name,Gross Wt (g),Net Wt (g),Taxable Value,CGST,SGST,IGST,Grand Total,Payment Status\n';
  for (const inv of invoices) {
    csv += `"${inv.invoiceNumber}","${new Date(inv.invoiceDate).toISOString().split('T')[0]}","${inv.customerName}",${inv.totalGrossWeight},${inv.totalNetWeight},${inv.subTotalTaxable},${inv.cgstAmount},${inv.sgstAmount},${inv.igstAmount},${inv.grandTotal},"${inv.paymentStatus}"\n`;
  }
  res.setHeader('Content-Type', 'text/csv');
  res.setHeader('Content-Disposition', 'attachment; filename="sales-invoices-report.csv"');
  return res.send(csv);
});

export default router;
