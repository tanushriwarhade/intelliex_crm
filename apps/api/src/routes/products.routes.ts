import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { DataStore } from '../services/store';
import { authGuard } from '../middleware/auth';
import { tenantGuard } from '../middleware/tenant';

const router = Router();
router.use(authGuard, tenantGuard);

const productSchema = z.object({
  name: z.string().min(2),
  sku: z.string().optional(),
  barcode: z.string().optional(),
  categoryId: z.string(),
  supplierId: z.string().optional(),
  metalType: z.string(),
  purityKarat: z.number().default(22),
  purityPercent: z.number().default(91.6),
  grossWeight: z.number().positive(),
  stoneWeight: z.number().default(0),
  makingChargeType: z.enum(['PER_GRAM', 'PERCENTAGE', 'FLAT']).default('PER_GRAM'),
  makingChargeValue: z.number().default(450),
  wastagePercent: z.number().default(3),
  huid: z.string().optional(),
  stoneType: z.string().optional(),
  stoneCount: z.number().default(0),
  diamondCaratWeight: z.number().default(0),
  diamondColour: z.string().optional(),
  diamondClarity: z.string().optional(),
  costPrice: z.number().default(0),
  basePrice: z.number().default(0),
  initialQuantity: z.number().default(1),
  branchId: z.string().optional(),
});

// List products
router.get('/', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const { query, categoryId, metalType } = req.query;

  let products = store.products.filter((p) => p.tenantId === tenantId && p.isActive);

  if (query) {
    const q = String(query).toLowerCase();
    products = products.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q) ||
        p.barcode.includes(q) ||
        (p.huid && p.huid.toLowerCase().includes(q))
    );
  }

  if (categoryId) {
    products = products.filter((p) => p.categoryId === categoryId);
  }

  if (metalType) {
    products = products.filter((p) => p.metalType === metalType);
  }

  const enriched = products.map((p) => {
    const cat = store.categories.find((c) => c.id === p.categoryId);
    const sup = store.suppliers.find((s) => s.id === p.supplierId);
    const invList = store.inventories.filter((i) => i.productId === p.id);
    const totalQty = invList.reduce((acc, i) => acc + i.quantity, 0);

    return {
      ...p,
      categoryName: cat?.name || 'General',
      supplierName: sup?.companyName || 'In-House Karigar',
      totalStockQuantity: totalQty,
      branchStock: invList,
    };
  });

  return res.json({ success: true, count: enriched.length, data: enriched });
});

// Categories list
router.get('/categories', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const categories = store.categories.filter((c) => c.tenantId === tenantId);
  return res.json({ success: true, data: categories });
});

// Single product
router.get('/:id', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const product = store.products.find((p) => p.id === req.params.id && p.tenantId === tenantId);

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  const cat = store.categories.find((c) => c.id === product.categoryId);
  const sup = store.suppliers.find((s) => s.id === product.supplierId);
  const invList = store.inventories.filter((i) => i.productId === product.id);

  return res.json({
    success: true,
    data: {
      ...product,
      category: cat,
      supplier: sup,
      inventory: invList,
    },
  });
});

// Add new product
router.post('/', (req: Request, res: Response) => {
  try {
    const data = productSchema.parse(req.body);
    const store = DataStore.getInstance();
    const tenantId = req.tenantId!;
    const branchId = data.branchId || store.branches.find((b) => b.tenantId === tenantId)?.id || 'branch-bandra-001';

    const prodId = `prod-${Date.now()}`;
    const netWeight = Math.max(0, data.grossWeight - data.stoneWeight);
    const sku = data.sku || `SKU-${data.metalType.slice(0, 3)}-${Date.now().toString().slice(-4)}`;
    const barcode = data.barcode || `8901234${Date.now().toString().slice(-6)}`;

    // Auto-calculate base price if not supplied
    let basePrice = data.basePrice;
    if (!basePrice || basePrice <= 0) {
      const liveRate = store.metalRates.find((m) => m.metalType === data.metalType)?.ratePerGram || 7000;
      const metalVal = netWeight * liveRate;
      const makingVal =
        data.makingChargeType === 'PER_GRAM'
          ? data.grossWeight * data.makingChargeValue
          : data.makingChargeType === 'PERCENTAGE'
          ? metalVal * (data.makingChargeValue / 100)
          : data.makingChargeValue;
      basePrice = Math.round(metalVal + makingVal);
    }

    const newProduct = {
      id: prodId,
      tenantId,
      categoryId: data.categoryId,
      supplierId: data.supplierId || null,
      sku,
      barcode,
      name: data.name,
      metalType: data.metalType,
      purityKarat: data.purityKarat,
      purityPercent: data.purityPercent,
      grossWeight: data.grossWeight,
      stoneWeight: data.stoneWeight,
      netWeight,
      makingChargeType: data.makingChargeType,
      makingChargeValue: data.makingChargeValue,
      wastagePercent: data.wastagePercent,
      isHallmarked: true,
      huid: data.huid || `H${Math.round(data.purityKarat * 41.6)}${Date.now().toString().slice(-4)}`,
      stoneType: data.stoneType || null,
      stoneCount: data.stoneCount,
      diamondCaratWeight: data.diamondCaratWeight,
      diamondColour: data.diamondColour || null,
      diamondClarity: data.diamondClarity || null,
      costPrice: data.costPrice || Math.round(basePrice * 0.82),
      basePrice,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    store.products.unshift(newProduct);

    // Create branch inventory
    store.inventories.push({
      id: `inv-${Date.now()}`,
      tenantId,
      branchId,
      productId: prodId,
      quantity: data.initialQuantity,
      minStockAlert: 1,
      locationBin: 'Tray-New-Arrivals',
    });

    // Record Stock In movement
    store.stockMovements.push({
      id: `mov-${Date.now()}`,
      tenantId,
      branchId,
      productId: prodId,
      movementType: 'STOCK_IN',
      quantity: data.initialQuantity,
      grossWeight: data.grossWeight * data.initialQuantity,
      netWeight: netWeight * data.initialQuantity,
      referenceNo: `PROD-NEW-${sku}`,
      reason: 'New Jewellery Item Inwarded',
      performedBy: req.user?.fullName || 'Inventory Manager',
      createdAt: new Date(),
    });

    return res.status(201).json({
      success: true,
      message: 'Product added to catalogue and inventory updated!',
      data: newProduct,
    });
  } catch (err: any) {
    return res.status(400).json({ success: false, message: err.message });
  }
});

// Update product
router.put('/:id', (req: Request, res: Response) => {
  const store = DataStore.getInstance();
  const tenantId = req.tenantId!;
  const product = store.products.find((p) => p.id === req.params.id && p.tenantId === tenantId);

  if (!product) {
    return res.status(404).json({ success: false, message: 'Product not found' });
  }

  Object.assign(product, req.body, { updatedAt: new Date() });

  return res.json({ success: true, message: 'Product specifications updated successfully', data: product });
});

export default router;
