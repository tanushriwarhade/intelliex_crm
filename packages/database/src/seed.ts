import { PrismaClient, UserRoleType, MetalType, ProductCategoryType, MakingChargeType, PaymentMethod, PaymentStatus, InvoiceStatus, RepairStatus, CustomOrderStatus, StockMovementType, MembershipTier, TaskPriority } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('--- STARTING INTELLIEX JEWELLERY CRM SEEDING ---');

  // Clean existing data for clean demo
  await prisma.$executeRawUnsafe('TRUNCATE TABLE "Tenant" CASCADE;');

  const passwordHash = await bcrypt.hash('Admin@123', 10);

  // 1. CREATE TENANT
  const tenant = await prisma.tenant.create({
    data: {
      name: 'IntellieX Softwares Demo Store',
      code: 'INTLX-JEWEL-01',
      subscriptionTier: 'ENTERPRISE',
      isActive: true,
    },
  });
  console.log(`Created Tenant: ${tenant.name} (${tenant.id})`);

  // 2. CREATE BUSINESS & SETTINGS
  const business = await prisma.business.create({
    data: {
      tenantId: tenant.id,
      legalName: 'Swarna Mahal Jewellers Private Limited',
      tradeName: 'Swarna Mahal Jewellers',
      gstin: '27AABCS1429B1Z5',
      pan: 'AABCS1429B',
      email: 'contact@swarnamahaljewellers.com',
      phone: '+91 98200 12345',
      website: 'https://www.swarnamahaljewellers.com',
      logoUrl: 'https://images.unsplash.com/photo-1515562141207-7a88fb7ce338?w=128&q=80',
      address: 'Shop 101, Luxury Arcade, Hill Road, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      country: 'India',
      currency: 'INR',
      financialYearStart: '04-01',
    },
  });

  await prisma.businessSettings.create({
    data: {
      tenantId: tenant.id,
      businessId: business.id,
      defaultGstRate: 3.00,
      makingChargeGstRate: 18.00,
      invoiceTerms: '1. All jewellery is certified and hallmarked as per BIS standards.\n2. Goods once sold cannot be returned without original invoice.\n3. Making charges are non-refundable.\n4. Gold exchange values are based on pure gold content calculated on daily rate.',
      quotationTerms: 'Quotations are valid for 24 hours due to bullion market price fluctuations.',
      enableLoyalty: true,
      loyaltyEarnRate: 1.00,
      loyaltyRedeemValue: 1.00,
      enableWhatsApp: true,
      metaPhoneNumberId: '10982347192834',
      metaWabaId: '29837482910293',
      metaAccessToken: 'EAAGdummyMetaTokenValidForLiveStructure',
      metaWebhookVerifyToken: 'intelliex_meta_webhook_verify_token_secure',
    },
  });

  // 3. CREATE BRANCHES
  const bandraBranch = await prisma.branch.create({
    data: {
      tenantId: tenant.id,
      businessId: business.id,
      name: 'Bandra Flagship Showroom',
      code: 'BANDRA-01',
      phone: '+91 22 2640 1111',
      email: 'bandra@swarnamahal.com',
      address: 'Shop 101, Luxury Arcade, Hill Road, Bandra West',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400050',
      gstin: '27AABCS1429B1Z5',
      invoicePrefix: 'SM-BND',
      isMainBranch: true,
      isActive: true,
    },
  });

  const zaveriBranch = await prisma.branch.create({
    data: {
      tenantId: tenant.id,
      businessId: business.id,
      name: 'Zaveri Bazaar Retail & Wholesale',
      code: 'ZAVERI-02',
      phone: '+91 22 2342 2222',
      email: 'zaveri@swarnamahal.com',
      address: '45, Bullion House, Shaikh Memon Street, Zaveri Bazaar',
      city: 'Mumbai',
      state: 'Maharashtra',
      pincode: '400002',
      gstin: '27AABCS1429B1Z5',
      invoicePrefix: 'SM-ZAV',
      isMainBranch: false,
      isActive: true,
    },
  });

  // 4. CREATE ROLES
  const roles = [
    { name: 'SaaS Super Admin', code: 'SUPER_ADMIN', roleType: UserRoleType.SUPER_ADMIN },
    { name: 'Business Owner', code: 'BUSINESS_OWNER', roleType: UserRoleType.BUSINESS_OWNER },
    { name: 'Store Manager', code: 'STORE_MANAGER', roleType: UserRoleType.STORE_MANAGER },
    { name: 'Accountant', code: 'ACCOUNTANT', roleType: UserRoleType.ACCOUNTANT },
    { name: 'Sales Manager', code: 'SALES_MANAGER', roleType: UserRoleType.SALES_MANAGER },
    { name: 'Sales Executive', code: 'SALES_EXECUTIVE', roleType: UserRoleType.SALES_EXECUTIVE },
    { name: 'Inventory Manager', code: 'INVENTORY_MANAGER', roleType: UserRoleType.INVENTORY_MANAGER },
    { name: 'Repair Staff', code: 'REPAIR_STAFF', roleType: UserRoleType.REPAIR_STAFF },
    { name: 'Read-only User', code: 'READ_ONLY_USER', roleType: UserRoleType.READ_ONLY_USER },
  ];

  const roleMap = new Map();
  for (const r of roles) {
    const roleRecord = await prisma.role.create({
      data: {
        tenantId: tenant.id,
        name: r.name,
        code: r.code,
        isSystem: true,
      },
    });
    roleMap.set(r.code, roleRecord);
  }

  // 5. CREATE USERS
  const usersData = [
    { email: 'superadmin@intelliex.com', name: 'Super Admin (IntellieX)', role: 'SUPER_ADMIN', branch: bandraBranch.id },
    { email: 'owner@swarnamahal.com', name: 'Vikramaditya Verma (Owner)', role: 'BUSINESS_OWNER', branch: bandraBranch.id },
    { email: 'manager@swarnamahal.com', name: 'Ramesh Kulkarni (Store Manager)', role: 'STORE_MANAGER', branch: bandraBranch.id },
    { email: 'accountant@swarnamahal.com', name: 'Deepak Joshi (Chief Accountant)', role: 'ACCOUNTANT', branch: bandraBranch.id },
    { email: 'salesmgr@swarnamahal.com', name: 'Ananya Deshmukh (Sales Manager)', role: 'SALES_MANAGER', branch: bandraBranch.id },
    { email: 'salesperson@swarnamahal.com', name: 'Kavita Solanki (Senior Sales)', role: 'SALES_EXECUTIVE', branch: bandraBranch.id },
    { email: 'inventory@swarnamahal.com', name: 'Sunil Rao (Inventory Head)', role: 'INVENTORY_MANAGER', branch: bandraBranch.id },
    { email: 'craftsman@swarnamahal.com', name: 'Bablu Karigar (Master Craftsman)', role: 'REPAIR_STAFF', branch: bandraBranch.id },
    { email: 'audit@swarnamahal.com', name: 'Sanjay Mehra (Auditor)', role: 'READ_ONLY_USER', branch: bandraBranch.id },
  ];

  const userMap = new Map();
  for (const u of usersData) {
    const userRecord = await prisma.user.create({
      data: {
        tenantId: tenant.id,
        branchId: u.branch,
        email: u.email,
        passwordHash: passwordHash,
        fullName: u.name,
        roleType: u.role as UserRoleType,
        isActive: true,
      },
    });

    const role = roleMap.get(u.role);
    if (role) {
      await prisma.userRole.create({
        data: {
          userId: userRecord.id,
          roleId: role.id,
        },
      });
    }
    userMap.set(u.email, userRecord);
  }

  // 6. CREATE EMPLOYEES
  const employeesData = [
    { code: 'EMP-001', name: 'Vikramaditya Verma', desig: 'Managing Director', dept: 'Executive', phone: '+91 98200 12345', email: 'owner@swarnamahal.com', salary: 250000, comm: 0, userEmail: 'owner@swarnamahal.com' },
    { code: 'EMP-002', name: 'Ramesh Kulkarni', desig: 'Showroom General Manager', dept: 'Operations', phone: '+91 98200 23456', email: 'manager@swarnamahal.com', salary: 90000, comm: 0.5, userEmail: 'manager@swarnamahal.com' },
    { code: 'EMP-003', name: 'Ananya Deshmukh', desig: 'Sales Floor Lead', dept: 'Sales', phone: '+91 98200 34567', email: 'salesmgr@swarnamahal.com', salary: 65000, comm: 1.0, userEmail: 'salesmgr@swarnamahal.com' },
    { code: 'EMP-004', name: 'Kavita Solanki', desig: 'Diamond & Bridal Consultant', dept: 'Sales', phone: '+91 98200 45678', email: 'salesperson@swarnamahal.com', salary: 45000, comm: 1.5, userEmail: 'salesperson@swarnamahal.com' },
    { code: 'EMP-005', name: 'Bablu Karigar', desig: 'Senior Goldsmith & Karigar', dept: 'Workshop', phone: '+91 98200 56789', email: 'craftsman@swarnamahal.com', salary: 50000, comm: 0, userEmail: 'craftsman@swarnamahal.com' },
  ];

  for (const emp of employeesData) {
    const userRec = userMap.get(emp.userEmail);
    await prisma.employee.create({
      data: {
        tenantId: tenant.id,
        branchId: bandraBranch.id,
        userId: userRec ? userRec.id : null,
        employeeCode: emp.code,
        fullName: emp.name,
        designation: emp.desig,
        department: emp.dept,
        phone: emp.phone,
        email: emp.email,
        monthlySalary: emp.salary,
        commissionPercent: emp.comm,
        isActive: true,
      },
    });
  }

  // 7. CREATE METAL RATES (Live & Benchmark Indian Bullion Rates)
  const metalRatesData = [
    { metalType: MetalType.GOLD_24K, rate: 7650.00 },
    { metalType: MetalType.GOLD_22K, rate: 7015.00 },
    { metalType: MetalType.GOLD_20K, rate: 6375.00 },
    { metalType: MetalType.GOLD_18K, rate: 5740.00 },
    { metalType: MetalType.GOLD_14K, rate: 4465.00 },
    { metalType: MetalType.SILVER, rate: 92.50 },
    { metalType: MetalType.PLATINUM, rate: 3200.00 },
  ];

  for (const mr of metalRatesData) {
    await prisma.metalRate.create({
      data: {
        tenantId: tenant.id,
        branchId: bandraBranch.id,
        metalType: mr.metalType,
        ratePerGram: mr.rate,
        updatedBy: 'Vikramaditya Verma (Owner)',
        notes: 'Official morning opening bullion board rate',
      },
    });
  }

  // 8. CREATE SUPPLIERS
  const suppliersData = [
    { code: 'SUP-001', company: 'Emerald Jewel Industry India Ltd', contact: 'K. Srinivasan', phone: '+91 422 245 9999', email: 'sales@emeraldjewel.in', gstin: '33AAACE1234F1Z8', city: 'Coimbatore', state: 'Tamil Nadu' },
    { code: 'SUP-002', company: 'Surat Diamond Crafts LLP', contact: 'Pravinbhai Mehta', phone: '+91 261 255 8888', email: 'pravin@suratdiamondcrafts.com', gstin: '24AABCS5678K1Z3', city: 'Surat', state: 'Gujarat' },
    { code: 'SUP-003', company: 'MMTC-PAMP India Pvt Ltd', contact: 'Rajesh Nair', phone: '+91 11 4123 4567', email: 'bullion@mmtcpamp.com', gstin: '07AAACM3333P1Z1', city: 'New Delhi', state: 'Delhi' },
  ];

  const supplierMap = new Map();
  for (const s of suppliersData) {
    const supRec = await prisma.supplier.create({
      data: {
        tenantId: tenant.id,
        code: s.code,
        companyName: s.company,
        contactPerson: s.contact,
        phone: s.phone,
        email: s.email,
        gstin: s.gstin,
        city: s.city,
        state: s.state,
      },
    });
    supplierMap.set(s.code, supRec);
  }

  // 9. CREATE PRODUCT CATEGORIES
  const categoriesData = [
    { name: 'Bridal & Traditional Gold', code: 'CAT-GOLD-BRD', type: ProductCategoryType.GOLD, desc: 'Necklaces, Haars, Kadas and Temple Jewellery' },
    { name: 'Diamond Solitaires & Rings', code: 'CAT-DIA-RNG', type: ProductCategoryType.DIAMOND, desc: 'Certified Diamond Engagement and Dailywear Rings' },
    { name: 'Antique Gold Bangles & Kadas', code: 'CAT-GOLD-BNG', type: ProductCategoryType.GOLD, desc: 'Pachisi, Nakshi, and Filigree Antique Bangles' },
    { name: 'Silver Articles & Pooja Essentials', code: 'CAT-SLV-ART', type: ProductCategoryType.SILVER, desc: 'Pooja Thalis, Diya sets, Idols and Dinnerware' },
    { name: 'Investment Coins & Gold Bars', code: 'CAT-COIN-BAR', type: ProductCategoryType.COINS_BARS, desc: '999 Fine Gold & Silver Hallmarked Minted Bars' },
    { name: 'Platinum Love Bands & Chains', code: 'CAT-PLAT-BND', type: ProductCategoryType.PLATINUM, desc: '950 Platinum Couple Bands and Chains' },
  ];

  const catMap = new Map();
  for (const c of categoriesData) {
    const catRec = await prisma.productCategory.create({
      data: {
        tenantId: tenant.id,
        name: c.name,
        code: c.code,
        categoryType: c.type,
        description: c.desc,
      },
    });
    catMap.set(c.code, catRec);
  }

  // 10. CREATE PRODUCTS & INVENTORY
  const productsData = [
    {
      sku: 'SKU-GLD-NK-001',
      barcode: '8901234000101',
      name: '22K Royal Kundan Bridal Haar Set',
      catCode: 'CAT-GOLD-BRD',
      supCode: 'SUP-001',
      metalType: MetalType.GOLD_22K,
      purityKarat: 22.0,
      purityPercent: 91.6,
      grossWeight: 68.450,
      stoneWeight: 8.200,
      netWeight: 60.250,
      makingType: MakingChargeType.PER_GRAM,
      makingVal: 550.00,
      wastage: 4.5,
      huid: 'H916A8201',
      stoneType: 'Polki & Pearls',
      stoneCount: 24,
      costPrice: 420000.00,
      basePrice: 512000.00,
      qtyBandra: 3,
      qtyZaveri: 1,
    },
    {
      sku: 'SKU-DIA-RG-002',
      barcode: '8901234000102',
      name: '18K Eternia Solitaire Diamond Ring (1.02 ct)',
      catCode: 'CAT-DIA-RNG',
      supCode: 'SUP-002',
      metalType: MetalType.GOLD_18K,
      purityKarat: 18.0,
      purityPercent: 75.0,
      grossWeight: 4.850,
      stoneWeight: 0.204, // 1.02 ct = 0.204 grams
      netWeight: 4.646,
      makingType: MakingChargeType.FLAT,
      makingVal: 12000.00,
      wastage: 0.0,
      huid: 'H750D9931',
      stoneType: 'Natural Diamond',
      stoneCount: 1,
      carat: 1.020,
      colour: 'E',
      clarity: 'VVS1',
      cut: 'Triple Excellent Round Brilliant',
      certNo: 'IGI-4928172938',
      certAgency: 'IGI India',
      costPrice: 285000.00,
      basePrice: 365000.00,
      qtyBandra: 5,
      qtyZaveri: 2,
    },
    {
      sku: 'SKU-GLD-BN-003',
      barcode: '8901234000103',
      name: '22K Antique Temple Lakshmi Kada Pair',
      catCode: 'CAT-GOLD-BNG',
      supCode: 'SUP-001',
      metalType: MetalType.GOLD_22K,
      purityKarat: 22.0,
      purityPercent: 91.6,
      grossWeight: 44.300,
      stoneWeight: 1.500,
      netWeight: 42.800,
      makingType: MakingChargeType.PER_GRAM,
      makingVal: 480.00,
      wastage: 3.5,
      huid: 'H916B1123',
      stoneType: 'Ruby Cabochons',
      stoneCount: 8,
      costPrice: 305000.00,
      basePrice: 368000.00,
      qtyBandra: 4,
      qtyZaveri: 3,
    },
    {
      sku: 'SKU-COI-GLD-004',
      barcode: '8901234000104',
      name: '24K 999 Fine Gold Minted Coin (10 Grams)',
      catCode: 'CAT-COIN-BAR',
      supCode: 'SUP-003',
      metalType: MetalType.GOLD_24K,
      purityKarat: 24.0,
      purityPercent: 99.9,
      grossWeight: 10.000,
      stoneWeight: 0.000,
      netWeight: 10.000,
      makingType: MakingChargeType.FLAT,
      makingVal: 800.00,
      wastage: 0.0,
      huid: 'H999M4412',
      costPrice: 76500.00,
      basePrice: 78500.00,
      qtyBandra: 25,
      qtyZaveri: 50,
    },
    {
      sku: 'SKU-SLV-THL-005',
      barcode: '8901234000105',
      name: '925 Pure Silver Maha Laxmi Aarti Thali (350g)',
      catCode: 'CAT-SLV-ART',
      supCode: 'SUP-001',
      metalType: MetalType.SILVER,
      purityKarat: 0.0,
      purityPercent: 92.5,
      grossWeight: 350.000,
      stoneWeight: 0.000,
      netWeight: 350.000,
      makingType: MakingChargeType.PER_GRAM,
      makingVal: 25.00,
      wastage: 0.0,
      huid: 'S925T1992',
      costPrice: 32375.00,
      basePrice: 42500.00,
      qtyBandra: 8,
      qtyZaveri: 12,
    },
    {
      sku: 'SKU-PLT-BND-006',
      barcode: '8901234000106',
      name: 'Pt950 His & Hers Platinum Diamond Love Bands',
      catCode: 'CAT-PLAT-BND',
      supCode: 'SUP-002',
      metalType: MetalType.PLATINUM,
      purityKarat: 0.0,
      purityPercent: 95.0,
      grossWeight: 12.500,
      stoneWeight: 0.060, // 0.30 ct
      netWeight: 12.440,
      makingType: MakingChargeType.FLAT,
      makingVal: 9500.00,
      wastage: 0.0,
      huid: 'P950D4412',
      stoneType: 'Diamond Accents',
      stoneCount: 6,
      carat: 0.300,
      colour: 'G',
      clarity: 'VS1',
      costPrice: 52000.00,
      basePrice: 74000.00,
      qtyBandra: 6,
      qtyZaveri: 2,
    },
  ];

  const productMap = new Map();
  for (const p of productsData) {
    const cat = catMap.get(p.catCode);
    const sup = supplierMap.get(p.supCode);
    const prodRec = await prisma.product.create({
      data: {
        tenantId: tenant.id,
        categoryId: cat.id,
        supplierId: sup ? sup.id : null,
        sku: p.sku,
        barcode: p.barcode,
        name: p.name,
        metalType: p.metalType,
        purityKarat: p.purityKarat,
        purityPercent: p.purityPercent,
        grossWeight: p.grossWeight,
        stoneWeight: p.stoneWeight,
        netWeight: p.netWeight,
        makingChargeType: p.makingType,
        makingChargeValue: p.makingVal,
        wastagePercent: p.wastage,
        isHallmarked: true,
        huid: p.huid,
        stoneType: p.stoneType,
        stoneCount: p.stoneCount || 0,
        diamondCaratWeight: p.carat || 0,
        diamondColour: p.colour,
        diamondClarity: p.clarity,
        diamondCut: p.cut,
        certificationNo: p.certNo,
        certificateAgency: p.certAgency,
        costPrice: p.costPrice,
        basePrice: p.basePrice,
        isActive: true,
      },
    });

    // Add branch inventories
    await prisma.inventory.create({
      data: {
        tenantId: tenant.id,
        branchId: bandraBranch.id,
        productId: prodRec.id,
        quantity: p.qtyBandra,
        minStockAlert: 2,
        locationBin: 'Tray-A1-Locker-4',
      },
    });

    await prisma.inventory.create({
      data: {
        tenantId: tenant.id,
        branchId: zaveriBranch.id,
        productId: prodRec.id,
        quantity: p.qtyZaveri,
        minStockAlert: 1,
        locationBin: 'Tray-Z2-Safe-1',
      },
    });

    // Initial stock movement
    await prisma.stockMovement.create({
      data: {
        tenantId: tenant.id,
        branchId: bandraBranch.id,
        productId: prodRec.id,
        movementType: StockMovementType.STOCK_IN,
        quantity: p.qtyBandra,
        grossWeight: p.grossWeight * p.qtyBandra,
        netWeight: p.netWeight * p.qtyBandra,
        reason: 'Initial Opening Stock & Verification',
        performedBy: 'Vikramaditya Verma (Owner)',
      },
    });

    productMap.set(p.sku, prodRec);
  }

  // 11. CREATE CUSTOMERS & LOYALTY ACCOUNTS
  const customersData = [
    {
      code: 'CUST-001',
      name: 'Rajesh Sharma',
      mobile: '+91 98210 55443',
      whatsapp: '+91 98210 55443',
      email: 'rajesh.sharma@gmail.com',
      dob: new Date('1978-04-12'),
      anniv: new Date('2003-11-28'),
      address: 'Apt 14B, Sea Green Towers, Bandra West',
      category: 'HNI_GOLD',
      points: 1250,
      tier: MembershipTier.PLATINUM,
    },
    {
      code: 'CUST-002',
      name: 'Priya Kapoor',
      mobile: '+91 98330 66778',
      whatsapp: '+91 98330 66778',
      email: 'priya.kapoor@outlook.com',
      dob: new Date('1991-08-22'),
      anniv: new Date('2019-02-14'),
      address: 'Bungalow 7, Khar Danda, Khar West',
      category: 'DIAMOND_ELITE',
      points: 3400,
      tier: MembershipTier.DIAMOND,
    },
    {
      code: 'CUST-003',
      name: 'Amit Patel',
      mobile: '+91 98790 11223',
      whatsapp: '+91 98790 11223',
      email: 'amit.patel@patelchem.com',
      dob: new Date('1984-12-05'),
      address: 'Plot 42, JVPD Scheme, Juhu',
      category: 'INVESTMENT_BULLION',
      points: 400,
      tier: MembershipTier.GOLD,
    },
  ];

  const customerMap = new Map();
  for (const c of customersData) {
    const custRec = await prisma.customer.create({
      data: {
        tenantId: tenant.id,
        customerCode: c.code,
        fullName: c.name,
        mobileNumber: c.mobile,
        whatsAppNumber: c.whatsapp,
        email: c.email,
        dateOfBirth: c.dob,
        anniversary: c.anniv,
        category: c.category,
        totalPurchases: 0.00,
        totalOutstanding: 0.00,
        addresses: {
          create: {
            addressLine1: c.address,
            city: 'Mumbai',
            state: 'Maharashtra',
            pincode: '400050',
            isDefault: true,
          },
        },
        loyaltyAccount: {
          create: {
            tenantId: tenant.id,
            tier: c.tier,
            pointsBalance: c.points,
            lifetimeEarned: c.points + 200,
            lifetimeRedeemed: 200,
          },
        },
      },
    });
    customerMap.set(c.code, custRec);
  }

  // 12. CREATE SALES INVOICE WITH GST & ITEMS
  const salesperson = userMap.get('salesperson@swarnamahal.com');
  const custRajesh = customerMap.get('CUST-001');
  const prodHaar = productMap.get('SKU-GLD-NK-001');

  // Let's create an actual completed sales invoice for Rajesh Sharma
  // Metal: 60.250g @ ₹7,015 = ₹4,22,653.75
  // Wastage 4.5% = 2.711g * ₹7015 = ₹19,017.67
  // Making: 68.450g @ ₹550 = ₹37,647.50
  // Stones: ₹15,000.00
  // Taxable: ₹4,94,318.92
  // CGST (1.5%): ₹7,414.78
  // SGST (1.5%): ₹7,414.78
  // Grand Total: ₹5,09,148.48

  const invoiceNumber = 'SM-BND-2026-001';
  const invoice = await prisma.salesInvoice.create({
    data: {
      tenantId: tenant.id,
      branchId: bandraBranch.id,
      customerId: custRajesh.id,
      salespersonId: salesperson.id,
      invoiceNumber: invoiceNumber,
      invoiceDate: new Date(),
      status: InvoiceStatus.ISSUED,
      isInterState: false,
      customerName: custRajesh.fullName,
      customerPhone: custRajesh.mobileNumber,
      customerAddress: 'Apt 14B, Sea Green Towers, Bandra West, Mumbai 400050',
      totalGrossWeight: 68.450,
      totalNetWeight: 60.250,
      subTotalTaxable: 494318.92,
      discountTotal: 0.00,
      cgstAmount: 7414.78,
      sgstAmount: 7414.78,
      igstAmount: 0.00,
      totalTaxAmount: 14829.56,
      roundOff: 0.52,
      grandTotal: 509149.00,
      netPayable: 509149.00,
      paidAmount: 509149.00,
      dueAmount: 0.00,
      paymentStatus: PaymentStatus.PAID,
      items: {
        create: {
          productId: prodHaar.id,
          productName: prodHaar.name,
          sku: prodHaar.sku,
          metalType: prodHaar.metalType,
          purityKarat: prodHaar.purityKarat,
          huid: prodHaar.huid,
          grossWeight: 68.450,
          stoneWeight: 8.200,
          netWeight: 60.250,
          metalRateSnapshot: 7015.00,
          metalValue: 422653.75,
          makingChargeType: MakingChargeType.PER_GRAM,
          makingChargeRate: 550.00,
          makingChargesTotal: 37647.50,
          wastagePercent: 4.5,
          wastageValue: 19017.67,
          stoneCharges: 15000.00,
          discountAmount: 0.00,
          taxableAmount: 494318.92,
          gstRate: 3.00,
          cgstAmount: 7414.78,
          sgstAmount: 7414.78,
          igstAmount: 0.00,
          totalAmount: 509148.48,
        },
      },
      payments: {
        createMany: {
          data: [
            {
              tenantId: tenant.id,
              paymentMethod: PaymentMethod.UPI,
              amount: 200000.00,
              transactionRef: 'UPI/HDFC/628192847192',
              receivedBy: 'Kavita Solanki',
            },
            {
              tenantId: tenant.id,
              paymentMethod: PaymentMethod.CARD,
              amount: 309149.00,
              transactionRef: 'POS-HDFC-TXN-881923',
              bankName: 'HDFC Bank',
              receivedBy: 'Kavita Solanki',
            },
          ],
        },
      },
    },
  });

  // Update customer total purchases
  await prisma.customer.update({
    where: { id: custRajesh.id },
    data: { totalPurchases: 509149.00 },
  });

  // Record stock deduction
  await prisma.stockMovement.create({
    data: {
      tenantId: tenant.id,
      branchId: bandraBranch.id,
      productId: prodHaar.id,
      movementType: StockMovementType.SALE,
      quantity: -1,
      grossWeight: 68.450,
      netWeight: 60.250,
      referenceNo: invoiceNumber,
      performedBy: 'Kavita Solanki',
      reason: 'POS Billing SM-BND-2026-001',
    },
  });

  // 13. CREATE REPAIR JOB
  const craftsman = userMap.get('craftsman@swarnamahal.com');
  const custPriya = customerMap.get('CUST-002');

  await prisma.repairJob.create({
    data: {
      tenantId: tenant.id,
      branchId: bandraBranch.id,
      customerId: custPriya.id,
      craftsmanId: craftsman.id,
      jobTicketNo: 'REP-2026-042',
      itemDescription: '18K Diamond Solitaire Ring - Prong re-tipping & Rhodium polish',
      metalType: MetalType.GOLD_18K,
      weightReceived: 4.850,
      finalWeight: 4.870,
      problemSummary: 'Center diamond prong is slightly loose; customer requested re-clawing and mirror white rhodium polish.',
      beforePhotoUrl: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=300&q=80',
      estimatedCharge: 3500.00,
      materialCharges: 1200.00,
      labourCharges: 2300.00,
      finalTotal: 3500.00,
      advancePaid: 1000.00,
      balanceDue: 2500.00,
      status: RepairStatus.IN_PROGRESS,
      promisedDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000),
      notes: 'Customer requires urgent delivery before anniversary celebration on Saturday.',
    },
  });

  // 14. CREATE CUSTOM ORDER
  await prisma.customOrder.create({
    data: {
      tenantId: tenant.id,
      branchId: bandraBranch.id,
      customerId: custPriya.id,
      craftsmanId: craftsman.id,
      orderNumber: 'ORD-CUSTOM-019',
      title: 'Bespoke Emerald & Rosecut Diamond Choker',
      description: 'Zambian Emerald central octagon stone surrounded by uncut polki diamonds set in 18K Yellow Gold with south sea pearl drops.',
      referenceImage: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=400&q=80',
      metalType: MetalType.GOLD_18K,
      estimatedWeight: 45.000,
      stoneDetails: '15 Carats Natural Emerald, 8 Carats Rosecut Polki',
      estimatedPrice: 380000.00,
      advancePaid: 100000.00,
      balanceDue: 280000.00,
      status: CustomOrderStatus.PRODUCTION,
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
      notes: 'CAD drawing approved by customer via WhatsApp on 24-Nov.',
    },
  });

  // 15. CREATE WHATSAPP TEMPLATES & MESSAGES
  const templates = [
    {
      name: 'invoice_ready_notification',
      category: 'UTILITY',
      bodyText: 'Namaste {{1}}! Thank you for shopping with {{2}}. Your GST invoice #{{3}} for {{4}} is generated and attached. We look forward to serving you again!',
      variables: ['customer_name', 'store_name', 'invoice_no', 'amount'],
    },
    {
      name: 'repair_status_ready',
      category: 'UTILITY',
      bodyText: 'Namaste {{1}}, your jewellery repair job {{2}} is completed and quality-verified. You can collect it from our {{3}} branch at your convenience.',
      variables: ['customer_name', 'job_ticket', 'branch_name'],
    },
    {
      name: 'rate_alert_gold',
      category: 'MARKETING',
      bodyText: 'Today’s Gold Bullion Rate at {{1}}: 22K Hallmarked Gold is {{2}}/gm. Visit us today for exclusive festive making charge offers!',
      variables: ['store_name', 'rate_per_gram'],
    },
    {
      name: 'anniversary_greeting',
      category: 'MARKETING',
      bodyText: 'Dear {{1}}, team {{2}} wishes you a very Happy Wedding Anniversary! Celebrate this special milestone with an exclusive 15% discount on making charges.',
      variables: ['customer_name', 'store_name'],
    },
  ];

  for (const t of templates) {
    await prisma.whatsAppTemplate.create({
      data: {
        tenantId: tenant.id,
        name: t.name,
        category: t.category,
        language: 'en',
        bodyText: t.bodyText,
        variables: t.variables,
        status: 'APPROVED',
      },
    });
  }

  // Add sample whatsapp log
  await prisma.whatsAppMessage.create({
    data: {
      tenantId: tenant.id,
      customerId: custRajesh.id,
      recipientPhone: custRajesh.mobileNumber,
      messageType: 'template',
      templateName: 'invoice_ready_notification',
      content: 'Namaste Rajesh Sharma! Thank you for shopping with Swarna Mahal Jewellers. Your GST invoice #SM-BND-2026-001 for ₹5,09,149.00 is generated and attached.',
      status: 'DELIVERED',
    },
  });

  // 16. CREATE NOTIFICATIONS & TASKS
  await prisma.notification.createMany({
    data: [
      {
        tenantId: tenant.id,
        userId: salesperson.id,
        type: 'ANNIVERSARY',
        title: 'Anniversary Follow-up Reminder',
        message: 'Rajesh Sharma has an upcoming anniversary on 28-Nov. Send personalized celebration offer.',
        link: '/customers',
      },
      {
        tenantId: tenant.id,
        userId: userMap.get('owner@swarnamahal.com')?.id,
        type: 'LOW_INVENTORY',
        title: 'Low Stock Alert: 22K Traditional Bridal Haar',
        message: 'Only 3 units remaining in Bandra Showroom.',
        link: '/inventory',
      },
      {
        tenantId: tenant.id,
        userId: craftsman.id,
        type: 'REPAIR_READY',
        title: 'Repair Job Due in 3 Days',
        message: 'Ticket REP-2026-042 for Priya Kapoor is promised for delivery soon.',
        link: '/repairs',
      },
    ],
  });

  const ownerUser = userMap.get('owner@swarnamahal.com');
  await prisma.task.createMany({
    data: [
      {
        tenantId: tenant.id,
        title: 'Physical Vault Gold Audit (November)',
        description: 'Verify 22K and 24K bullion count in Bandra main locker against software ledger.',
        priority: TaskPriority.HIGH,
        status: 'IN_PROGRESS',
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        createdById: ownerUser.id,
        assignedToId: userMap.get('inventory@swarnamahal.com')?.id,
      },
      {
        tenantId: tenant.id,
        title: 'Review CAD sample for Custom Choker ORD-CUSTOM-019',
        description: 'Check prongs depth and weight tolerance before final casting.',
        priority: TaskPriority.URGENT,
        status: 'PENDING',
        dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        createdById: ownerUser.id,
        assignedToId: craftsman.id,
      },
    ],
  });

  console.log('--- INTELLIEX JEWELLERY CRM SEEDED SUCCESSFULLY! ---');
}

main()
  .catch((e) => {
    console.error('Seed Error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
