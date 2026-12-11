import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

// Get complete inventory list with branch stock, valuation, low stock warnings
router.get('/', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const { branchId, lowStockOnly } = req.query;

  let list = store.inventories.filter((i) => i.tenantId === tenantId);

  if (branchId) {
    list = list.filter((i) => i.branchId === branchId);
  }

  if (lowStockOnly === 'true') {
    list = list.filter((i) => i.quantity <= i.minStockAlert);
  }

  const enriched = list.map((inv) => {
    const prod = store.products.find((p) => p.id === inv.productId);
    const branch = store.branches.find((b) => b.id === inv.branchId);
    const cat = prod ? store.categories.find((c) => c.id === prod.categoryId) : null;

    return {
      ...inv,
      product: prod,
      branchName: branch?.name || 'Main Branch',
      branchCode: branch?.code || 'MAIN',
      categoryName: cat?.name || 'General',
      isLowStock: inv.quantity <= inv.minStockAlert,
      stockValue: (Number(prod?.basePrice || 0) * inv.quantity),
    };
  });

  const totalValue = enriched.reduce((acc, i) => acc + i.stockValue, 0);
  const totalUnits = enriched.reduce((acc, i) => acc + i.quantity, 0);

  return res.json({
    success: true,
    count: enriched.length,
    summary: { totalUnits, totalValue },
    data: enriched,
  });
});

// Stock Movements Audit Ledger
router.get('/movements', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;

  const movements = store.stockMovements.filter((m) => m.tenantId === tenantId);
  const enriched = movements.map((m) => {
    const prod = store.products.find((p) => p.id === m.productId);
    const branch = store.branches.find((b) => b.id === m.branchId);

    return {
      ...m,
      productName: prod?.name || 'Unknown Item',
      sku: prod?.sku || '',
      barcode: prod?.barcode || '',
      metalType: prod?.metalType,
      branchName: branch?.name || 'Main Branch',
    };
  });

  return res.json({ success: true, count: enriched.length, data: enriched });
});

// Inward Stock (Stock In)
router.post('/stock-in', (req: Request, res: Response) => {
  const schema = z.object({
    productId: z.string(),
    branchId: z.string(),
    quantity: z.number().int().positive(),
    reason: z.string().default('Vendor Delivery / Vault Refill'),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;

    const prod = store.products.find((p) => p.id === data.productId && p.tenantId === tenantId);
    if (!prod) return res.status(404).json({ success: false, message: 'Product not found' });

    let inv = store.inventories.find((i) => i.productId === data.productId && i.branchId === data.branchId);
    if (!inv) {
      inv = {
        id: `inv-${Date.now()}`,
        tenantId,
        branchId: data.branchId,
        productId: data.productId,
        quantity: 0,
        minStockAlert: 1,
      };
      store.inventories.push(inv);
    }

    inv.quantity += data.quantity;

    store.stockMovements.unshift({
      id: `mov-${Date.now()}`,
      tenantId,
      branchId: data.branchId,
      productId: data.productId,
      movementType: 'STOCK_IN',
      quantity: data.quantity,
      grossWeight: Number(prod.grossWeight) * data.quantity,
      netWeight: Number(prod.netWeight) * data.quantity,
      referenceNo: `IN-${Date.now().toString().slice(-4)}`,
      reason: data.reason,
      performedBy: req.user?.fullName || 'Inventory Officer',
      createdAt: new Date(),
    });

    return res.json({
      success: true,
      message: `Stock inwarded successfully! New stock count: ${inv.quantity}`,
      data: inv,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

// Stock Transfer Between Branches
router.post('/stock-transfer', (req: Request, res: Response) => {
  const schema = z.object({
    productId: z.string(),
    fromBranchId: z.string(),
    toBranchId: z.string(),
    quantity: z.number().int().positive(),
    reason: z.string().default('Inter-showroom inventory balancing'),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;

    if (data.fromBranchId === data.toBranchId) {
      return res.status(400).json({ success: false, message: 'Source and destination branches cannot be the same' });
    }

    const prod = store.products.find((p) => p.id === data.productId && p.tenantId === tenantId);
    if (!prod) return res.status(404).json({ success: false, message: 'Product not found' });

    const sourceInv = store.inventories.find((i) => i.productId === data.productId && i.branchId === data.fromBranchId);
    if (!sourceInv || sourceInv.quantity < data.quantity) {
      return res.status(400).json({
        success: false,
        message: `Insufficient inventory at source branch. Available: ${sourceInv?.quantity || 0}, requested: ${data.quantity}`,
      });
    }

    let targetInv = store.inventories.find((i) => i.productId === data.productId && i.branchId === data.toBranchId);
    if (!targetInv) {
      targetInv = {
        id: `inv-${Date.now()}`,
        tenantId,
        branchId: data.toBranchId,
        productId: data.productId,
        quantity: 0,
        minStockAlert: 1,
      };
      store.inventories.push(targetInv);
    }

    // Deduct from source and add to target
    sourceInv.quantity -= data.quantity;
    targetInv.quantity += data.quantity;

    // Movement logs
    const refNo = `TRF-${Date.now().toString().slice(-4)}`;
    store.stockMovements.unshift({
      id: `mov-${Date.now()}-out`,
      tenantId,
      branchId: data.fromBranchId,
      productId: data.productId,
      movementType: 'TRANSFER_OUT',
      quantity: -data.quantity,
      grossWeight: Number(prod.grossWeight) * data.quantity,
      netWeight: Number(prod.netWeight) * data.quantity,
      referenceNo: refNo,
      reason: `${data.reason} (Transfer to ${data.toBranchId})`,
      performedBy: req.user?.fullName || 'Inventory Officer',
      createdAt: new Date(),
    });

    store.stockMovements.unshift({
      id: `mov-${Date.now()}-in`,
      tenantId,
      branchId: data.toBranchId,
      productId: data.productId,
      movementType: 'TRANSFER_IN',
      quantity: data.quantity,
      grossWeight: Number(prod.grossWeight) * data.quantity,
      netWeight: Number(prod.netWeight) * data.quantity,
      referenceNo: refNo,
      reason: `${data.reason} (Transfer from ${data.fromBranchId})`,
      performedBy: req.user?.fullName || 'Inventory Officer',
      createdAt: new Date(),
    });

    return res.json({
      success: true,
      message: `Successfully transferred ${data.quantity} units to target branch!`,
      data: { sourceInv, targetInv },
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

// Stock Adjustment (Physical Verification)
router.post('/adjust', (req: Request, res: Response) => {
  const schema = z.object({
    productId: z.string(),
    branchId: z.string(),
    adjustedQuantity: z.number().int().min(0),
    reason: z.string().min(3),
  });

  try {
    const data = schema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;

    const prod = store.products.find((p) => p.id === data.productId && p.tenantId === tenantId);
    if (!prod) return res.status(404).json({ success: false, message: 'Product not found' });

    let inv = store.inventories.find((i) => i.productId === data.productId && i.branchId === data.branchId);
    if (!inv) {
      inv = {
        id: `inv-${Date.now()}`,
        tenantId,
        branchId: data.branchId,
        productId: data.productId,
        quantity: 0,
        minStockAlert: 1,
      };
      store.inventories.push(inv);
    }

    const diff = data.adjustedQuantity - inv.quantity;
    inv.quantity = data.adjustedQuantity;

    store.stockMovements.unshift({
      id: `mov-${Date.now()}`,
      tenantId,
      branchId: data.branchId,
      productId: data.productId,
      movementType: diff >= 0 ? 'ADJUSTMENT_ADD' : 'ADJUSTMENT_REMOVE',
      quantity: diff,
      grossWeight: Number(prod.grossWeight) * Math.abs(diff),
      netWeight: Number(prod.netWeight) * Math.abs(diff),
      referenceNo: `ADJ-${Date.now().toString().slice(-4)}`,
      reason: `Physical Stock Audit: ${data.reason}`,
      performedBy: req.user?.fullName || 'Auditor',
      createdAt: new Date(),
    });

    return res.json({
      success: true,
      message: 'Physical stock verification recorded and ledger updated.',
      data: inv,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

export default router;
