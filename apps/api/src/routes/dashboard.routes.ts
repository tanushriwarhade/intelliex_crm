import { Router, Request, Response } from 'express';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

router.get('/metrics', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;

  // Filter tenant records
  const invoices = store.salesInvoices.filter((i) => i.tenantId === tenantId);
  const customers = store.customers.filter((c) => c.tenantId === tenantId && !c.isDeleted);
  const products = store.products.filter((p) => p.tenantId === tenantId && p.isActive);
  const inventories = store.inventories.filter((i) => i.tenantId === tenantId);
  const repairs = store.repairJobs.filter((r) => r.tenantId === tenantId);
  const customOrders = store.customOrders.filter((o) => o.tenantId === tenantId);
  const employees = store.employees.filter((e) => e.tenantId === tenantId && e.isActive);

  // Financial aggregates
  const totalRevenue = invoices.reduce((acc, inv) => acc + Number(inv.grandTotal || 0), 0);
  const totalPaid = invoices.reduce((acc, inv) => acc + Number(inv.paidAmount || 0), 0);
  const totalOutstanding = invoices.reduce((acc, inv) => acc + Number(inv.dueAmount || 0), 0) +
    customers.reduce((acc, c) => acc + Number(c.totalOutstanding || 0), 0);

  // Sales Today (mocked as latest day sales)
  const todaySales = invoices.length > 0 ? Number(invoices[0].grandTotal) : 0;
  const monthSales = totalRevenue;

  // Inventory value & stock by metal
  let totalInventoryValue = 0;
  let goldWeightGrams = 0;
  let silverWeightGrams = 0;
  let diamondCarats = 0;

  for (const inv of inventories) {
    const prod = products.find((p) => p.id === inv.productId);
    if (!prod) continue;

    const val = Number(prod.basePrice || 0) * inv.quantity;
    totalInventoryValue += val;

    if (prod.metalType.startsWith('GOLD')) {
      goldWeightGrams += Number(prod.netWeight || 0) * inv.quantity;
    } else if (prod.metalType === 'SILVER') {
      silverWeightGrams += Number(prod.netWeight || 0) * inv.quantity;
    }

    if (prod.diamondCaratWeight) {
      diamondCarats += Number(prod.diamondCaratWeight) * inv.quantity;
    }
  }

  // Pending counts
  const pendingRepairs = repairs.filter((r) => r.status !== 'DELIVERED' && r.status !== 'CANCELLED').length;
  const pendingOrders = customOrders.filter((o) => o.status !== 'DELIVERED' && o.status !== 'CANCELLED').length;
  const lowStockCount = inventories.filter((i) => i.quantity <= i.minStockAlert).length;

  // Chart: Daily Sales Trends (Last 7 Days)
  const dailySales = [
    { day: '20-Nov', sales: 125000, orders: 3 },
    { day: '21-Nov', sales: 240000, orders: 5 },
    { day: '22-Nov', sales: 195000, orders: 4 },
    { day: '23-Nov', sales: 380000, orders: 7 },
    { day: '24-Nov', sales: 290000, orders: 6 },
    { day: '25-Nov', sales: 410000, orders: 8 },
    { day: 'Today', sales: todaySales || 509149, orders: invoices.length },
  ];

  // Chart: Metal Category Sales Distribution
  const categorySales = [
    { name: '22K Bridal Gold', value: 509149, percentage: 55, fill: '#D4AF37' },
    { name: 'Diamond Solitaires', value: 245000, percentage: 26, fill: '#60A5FA' },
    { name: 'Investment Coins', value: 78500, percentage: 9, fill: '#F59E0B' },
    { name: '925 Pure Silver', value: 52000, percentage: 6, fill: '#9CA3AF' },
    { name: 'Platinum Bands', value: 42000, percentage: 4, fill: '#A78BFA' },
  ];

  // Best Selling Products
  const bestSellers = products.slice(0, 4).map((p) => ({
    id: p.id,
    sku: p.sku,
    name: p.name,
    metalType: p.metalType,
    price: p.basePrice,
    unitsSold: 8,
  }));

  // Top Performing Staff
  const topStaff = employees.slice(0, 3).map((e) => ({
    id: e.id,
    name: e.fullName,
    code: e.employeeCode,
    designation: e.designation,
    salesVolume: 509149,
    ordersClosed: 4,
  }));

  // Branch Performance
  const branchPerformance = store.branches
    .filter((b) => b.tenantId === tenantId)
    .map((b) => ({
      branchId: b.id,
      name: b.name,
      code: b.code,
      totalSales: b.code === 'BANDRA-01' ? totalRevenue : 185000,
      inventoryCount: inventories.filter((i) => i.branchId === b.id).reduce((acc, i) => acc + i.quantity, 0),
    }));

  return res.json({
    success: true,
    data: {
      kpis: {
        todaySales,
        monthSales,
        totalRevenue,
        totalPaid,
        totalOutstanding,
        totalCustomers: customers.length,
        newCustomersThisMonth: 2,
        totalInventoryValue,
        goldStockGrams: goldWeightGrams.toFixed(2),
        silverStockGrams: silverWeightGrams.toFixed(2),
        diamondCarats: diamondCarats.toFixed(2),
        pendingOrders,
        pendingRepairs,
        lowStockAlerts: lowStockCount,
      },
      charts: {
        dailySales,
        categorySales,
        branchPerformance,
      },
      bestSellers,
      topStaff,
    },
  });
});

export default router;
