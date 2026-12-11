import { prisma } from '@intelliex/database';
import bcrypt from 'bcryptjs';

// Realistic in-memory state seeded with initial enterprise data
// If PostgreSQL is connected and healthy, prisma is used;
// otherwise this fallback store operates seamlessly with the exact same relational semantics.

export class DataStore {
  private static instance: DataStore;
  public isPrismaActive = false;

  public tenants: any[] = [];
  public businesses: any[] = [];
  public branches: any[] = [];
  public settings: any[] = [];
  public roles: any[] = [];
  public users: any[] = [];
  public userRoles: any[] = [];
  public employees: any[] = [];
  public attendances: any[] = [];
  public metalRates: any[] = [];
  public suppliers: any[] = [];
  public categories: any[] = [];
  public products: any[] = [];
  public inventories: any[] = [];
  public stockMovements: any[] = [];
  public customers: any[] = [];
  public customerAddresses: any[] = [];
  public customerNotes: any[] = [];
  public loyaltyAccounts: any[] = [];
  public salesInvoices: any[] = [];
  public purchases: any[] = [];
  public payments: any[] = [];
  public expenses: any[] = [];
  public repairJobs: any[] = [];
  public customOrders: any[] = [];
  public tasks: any[] = [];
  public notifications: any[] = [];
  public whatsappTemplates: any[] = [];
  public whatsappMessages: any[] = [];
  public auditLogs: any[] = [];

  private constructor() {
    this.initSeedData();
    this.checkPrismaConnection();
  }

  public static getInstance(): DataStore {
    if (!DataStore.instance) {
      DataStore.instance = new DataStore();
    }
    return DataStore.instance;
  }

  private async checkPrismaConnection() {
    try {
      await prisma.$queryRawUnsafe('SELECT 1;');
      this.isPrismaActive = true;
      console.log('✓ Connected to PostgreSQL via Prisma ORM');
    } catch (err) {
      this.isPrismaActive = false;
      console.log('ℹ PostgreSQL not reachable directly, initialized high-performance in-memory enterprise database store');
    }
  }

  private initSeedData() {
    const defaultPasswordHash = bcrypt.hashSync('Admin@123', 10);
    const tenantId = 'tenant-cuid-001';
    const businessId = 'biz-cuid-001';
    const bandraBranchId = 'branch-bandra-001';
    const zaveriBranchId = 'branch-zaveri-002';

    // 1. Tenant
    this.tenants.push({
      id: tenantId,
      name: 'IntellieX Softwares Demo Store',
      code: 'INTLX-JEWEL-01',
      subscriptionTier: 'ENTERPRISE',
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // 2. Business
    this.businesses.push({
      id: businessId,
      tenantId,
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
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // 3. Settings
    this.settings.push({
      id: 'settings-001',
      tenantId,
      businessId,
      defaultGstRate: 3.00,
      makingChargeGstRate: 18.00,
      invoiceTerms: '1. Certified & hallmarked as per BIS standards.\n2. Goods once sold cannot be returned without original invoice.\n3. Making charges are non-refundable.\n4. Gold exchange rate as per daily bullion board.',
      quotationTerms: 'Quotations valid for 24 hours based on bullion rate.',
      enableLoyalty: true,
      loyaltyEarnRate: 1.00,
      loyaltyRedeemValue: 1.00,
      enableWhatsApp: true,
      metaPhoneNumberId: '10982347192834',
      metaWabaId: '29837482910293',
      metaAccessToken: 'EAAGdummyMetaTokenValidForLiveStructure',
      metaWebhookVerifyToken: 'intelliex_meta_webhook_verify_token_secure',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // 4. Branches
    this.branches.push(
      {
        id: bandraBranchId,
        tenantId,
        businessId,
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
        createdAt: new Date(),
        updatedAt: new Date(),
      },
      {
        id: zaveriBranchId,
        tenantId,
        businessId,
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
        createdAt: new Date(),
        updatedAt: new Date(),
      }
    );

    // 5. Users
    const users = [
      { id: 'user-001', email: 'superadmin@intelliex.com', name: 'Super Admin (IntellieX)', role: 'SUPER_ADMIN' },
      { id: 'user-002', email: 'owner@swarnamahal.com', name: 'Vikramaditya Verma (Owner)', role: 'BUSINESS_OWNER' },
      { id: 'user-003', email: 'manager@swarnamahal.com', name: 'Ramesh Kulkarni (Store Manager)', role: 'STORE_MANAGER' },
      { id: 'user-004', email: 'accountant@swarnamahal.com', name: 'Deepak Joshi (Chief Accountant)', role: 'ACCOUNTANT' },
      { id: 'user-005', email: 'salesmgr@swarnamahal.com', name: 'Ananya Deshmukh (Sales Manager)', role: 'SALES_MANAGER' },
      { id: 'user-006', email: 'salesperson@swarnamahal.com', name: 'Kavita Solanki (Senior Sales)', role: 'SALES_EXECUTIVE' },
      { id: 'user-007', email: 'inventory@swarnamahal.com', name: 'Sunil Rao (Inventory Head)', role: 'INVENTORY_MANAGER' },
      { id: 'user-008', email: 'craftsman@swarnamahal.com', name: 'Bablu Karigar (Master Craftsman)', role: 'REPAIR_STAFF' },
      { id: 'user-009', email: 'audit@swarnamahal.com', name: 'Sanjay Mehra (Auditor)', role: 'READ_ONLY_USER' },
    ];

    for (const u of users) {
      this.users.push({
        id: u.id,
        tenantId,
        branchId: bandraBranchId,
        email: u.email,
        passwordHash: defaultPasswordHash,
        fullName: u.name,
        roleType: u.role,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date(),
      });
    }

    // 6. Employees
    this.employees.push(
      { id: 'emp-001', tenantId, branchId: bandraBranchId, employeeCode: 'EMP-001', fullName: 'Vikramaditya Verma', designation: 'Managing Director', department: 'Executive', phone: '+91 98200 12345', email: 'owner@swarnamahal.com', monthlySalary: 250000, commissionPercent: 0, isActive: true },
      { id: 'emp-002', tenantId, branchId: bandraBranchId, employeeCode: 'EMP-002', fullName: 'Ramesh Kulkarni', designation: 'Showroom General Manager', department: 'Operations', phone: '+91 98200 23456', email: 'manager@swarnamahal.com', monthlySalary: 90000, commissionPercent: 0.5, isActive: true },
      { id: 'emp-003', tenantId, branchId: bandraBranchId, employeeCode: 'EMP-003', fullName: 'Ananya Deshmukh', designation: 'Sales Floor Lead', department: 'Sales', phone: '+91 98200 34567', email: 'salesmgr@swarnamahal.com', monthlySalary: 65000, commissionPercent: 1.0, isActive: true },
      { id: 'emp-004', tenantId, branchId: bandraBranchId, employeeCode: 'EMP-004', fullName: 'Kavita Solanki', designation: 'Diamond & Bridal Consultant', department: 'Sales', phone: '+91 98200 45678', email: 'salesperson@swarnamahal.com', monthlySalary: 45000, commissionPercent: 1.5, isActive: true },
      { id: 'emp-005', tenantId, branchId: bandraBranchId, employeeCode: 'EMP-005', fullName: 'Bablu Karigar', designation: 'Senior Goldsmith & Karigar', department: 'Workshop', phone: '+91 98200 56789', email: 'craftsman@swarnamahal.com', monthlySalary: 50000, commissionPercent: 0, isActive: true }
    );

    // 7. Metal Rates
    this.metalRates.push(
      { id: 'rate-001', tenantId, branchId: bandraBranchId, metalType: 'GOLD_24K', ratePerGram: 7650.00, effectiveDate: new Date(), updatedBy: 'Vikramaditya Verma', notes: 'Morning bullion rate' },
      { id: 'rate-002', tenantId, branchId: bandraBranchId, metalType: 'GOLD_22K', ratePerGram: 7015.00, effectiveDate: new Date(), updatedBy: 'Vikramaditya Verma', notes: 'Standard 916 jewellery benchmark' },
      { id: 'rate-003', tenantId, branchId: bandraBranchId, metalType: 'GOLD_20K', ratePerGram: 6375.00, effectiveDate: new Date(), updatedBy: 'Vikramaditya Verma', notes: 'Antique jewellery benchmark' },
      { id: 'rate-004', tenantId, branchId: bandraBranchId, metalType: 'GOLD_18K', ratePerGram: 5740.00, effectiveDate: new Date(), updatedBy: 'Vikramaditya Verma', notes: 'Diamond jewellery benchmark' },
      { id: 'rate-005', tenantId, branchId: bandraBranchId, metalType: 'GOLD_14K', ratePerGram: 4465.00, effectiveDate: new Date(), updatedBy: 'Vikramaditya Verma', notes: 'Lightweight jewellery benchmark' },
      { id: 'rate-006', tenantId, branchId: bandraBranchId, metalType: 'SILVER', ratePerGram: 92.50, effectiveDate: new Date(), updatedBy: 'Vikramaditya Verma', notes: '92.5% silver rate' },
      { id: 'rate-007', tenantId, branchId: bandraBranchId, metalType: 'PLATINUM', ratePerGram: 3200.00, effectiveDate: new Date(), updatedBy: 'Vikramaditya Verma', notes: 'Pt950 rate' }
    );

    // 8. Suppliers
    this.suppliers.push(
      { id: 'sup-001', tenantId, code: 'SUP-001', companyName: 'Emerald Jewel Industry India Ltd', contactPerson: 'K. Srinivasan', phone: '+91 422 245 9999', email: 'sales@emeraldjewel.in', gstin: '33AAACE1234F1Z8', city: 'Coimbatore', state: 'Tamil Nadu', outstandingBalance: 450000.00 },
      { id: 'sup-002', tenantId, code: 'SUP-002', companyName: 'Surat Diamond Crafts LLP', contactPerson: 'Pravinbhai Mehta', phone: '+91 261 255 8888', email: 'pravin@suratdiamondcrafts.com', gstin: '24AABCS5678K1Z3', city: 'Surat', state: 'Gujarat', outstandingBalance: 120000.00 },
      { id: 'sup-003', tenantId, code: 'SUP-003', companyName: 'MMTC-PAMP India Pvt Ltd', contactPerson: 'Rajesh Nair', phone: '+91 11 4123 4567', email: 'bullion@mmtcpamp.com', gstin: '07AAACM3333P1Z1', city: 'New Delhi', state: 'Delhi', outstandingBalance: 0.00 }
    );

    // 9. Categories
    this.categories.push(
      { id: 'cat-001', tenantId, name: 'Bridal & Traditional Gold', code: 'CAT-GOLD-BRD', categoryType: 'GOLD', description: 'Necklaces, Haars and Bridal Sets' },
      { id: 'cat-002', tenantId, name: 'Diamond Solitaires & Rings', code: 'CAT-DIA-RNG', categoryType: 'DIAMOND', description: 'Certified Solitaire Engagement Rings' },
      { id: 'cat-003', tenantId, name: 'Antique Gold Bangles & Kadas', code: 'CAT-GOLD-BNG', categoryType: 'GOLD', description: 'Handcrafted Antique Temple Bangles' },
      { id: 'cat-004', tenantId, name: 'Silver Articles & Pooja Essentials', code: 'CAT-SLV-ART', categoryType: 'SILVER', description: 'Hallmarked Pure Silver Pooja Thalis' },
      { id: 'cat-005', tenantId, name: 'Investment Coins & Gold Bars', code: 'CAT-COIN-BAR', categoryType: 'COINS_BARS', description: '999 Fine Gold & Silver Minted Bars' },
      { id: 'cat-006', tenantId, name: 'Platinum Love Bands & Chains', code: 'CAT-PLAT-BND', categoryType: 'PLATINUM', description: 'Pt950 Couple Love Bands' }
    );

    // 10. Products
    this.products.push(
      {
        id: 'prod-001',
        tenantId,
        categoryId: 'cat-001',
        supplierId: 'sup-001',
        sku: 'SKU-GLD-NK-001',
        barcode: '8901234000101',
        name: '22K Royal Kundan Bridal Haar Set',
        metalType: 'GOLD_22K',
        purityKarat: 22.0,
        purityPercent: 91.6,
        grossWeight: 68.450,
        stoneWeight: 8.200,
        netWeight: 60.250,
        makingChargeType: 'PER_GRAM',
        makingChargeValue: 550.00,
        wastagePercent: 4.5,
        isHallmarked: true,
        huid: 'H916A8201',
        stoneType: 'Polki & Pearls',
        stoneCount: 24,
        costPrice: 420000.00,
        basePrice: 512000.00,
        isActive: true,
      },
      {
        id: 'prod-002',
        tenantId,
        categoryId: 'cat-002',
        supplierId: 'sup-002',
        sku: 'SKU-DIA-RG-002',
        barcode: '8901234000102',
        name: '18K Eternia Solitaire Diamond Ring (1.02 ct)',
        metalType: 'GOLD_18K',
        purityKarat: 18.0,
        purityPercent: 75.0,
        grossWeight: 4.850,
        stoneWeight: 0.204,
        netWeight: 4.646,
        makingChargeType: 'FLAT',
        makingChargeValue: 12000.00,
        wastagePercent: 0.0,
        isHallmarked: true,
        huid: 'H750D9931',
        stoneType: 'Natural Diamond',
        stoneCount: 1,
        diamondCaratWeight: 1.020,
        diamondColour: 'E',
        diamondClarity: 'VVS1',
        diamondCut: 'Triple Excellent Round Brilliant',
        certificationNo: 'IGI-4928172938',
        certificateAgency: 'IGI India',
        costPrice: 285000.00,
        basePrice: 365000.00,
        isActive: true,
      },
      {
        id: 'prod-003',
        tenantId,
        categoryId: 'cat-003',
        supplierId: 'sup-001',
        sku: 'SKU-GLD-BN-003',
        barcode: '8901234000103',
        name: '22K Antique Temple Lakshmi Kada Pair',
        metalType: 'GOLD_22K',
        purityKarat: 22.0,
        purityPercent: 91.6,
        grossWeight: 44.300,
        stoneWeight: 1.500,
        netWeight: 42.800,
        makingChargeType: 'PER_GRAM',
        makingChargeValue: 480.00,
        wastagePercent: 3.5,
        isHallmarked: true,
        huid: 'H916B1123',
        stoneType: 'Ruby Cabochons',
        stoneCount: 8,
        costPrice: 305000.00,
        basePrice: 368000.00,
        isActive: true,
      },
      {
        id: 'prod-004',
        tenantId,
        categoryId: 'cat-005',
        supplierId: 'sup-003',
        sku: 'SKU-COI-GLD-004',
        barcode: '8901234000104',
        name: '24K 999 Fine Gold Minted Coin (10 Grams)',
        metalType: 'GOLD_24K',
        purityKarat: 24.0,
        purityPercent: 99.9,
        grossWeight: 10.000,
        stoneWeight: 0.000,
        netWeight: 10.000,
        makingChargeType: 'FLAT',
        makingChargeValue: 800.00,
        wastagePercent: 0.0,
        isHallmarked: true,
        huid: 'H999M4412',
        costPrice: 76500.00,
        basePrice: 78500.00,
        isActive: true,
      },
      {
        id: 'prod-005',
        tenantId,
        categoryId: 'cat-004',
        supplierId: 'sup-001',
        sku: 'SKU-SLV-THL-005',
        barcode: '8901234000105',
        name: '925 Pure Silver Maha Laxmi Aarti Thali (350g)',
        metalType: 'SILVER',
        purityKarat: 0.0,
        purityPercent: 92.5,
        grossWeight: 350.000,
        stoneWeight: 0.000,
        netWeight: 350.000,
        makingChargeType: 'PER_GRAM',
        makingChargeValue: 25.00,
        wastagePercent: 0.0,
        isHallmarked: true,
        huid: 'S925T1992',
        costPrice: 32375.00,
        basePrice: 42500.00,
        isActive: true,
      },
      {
        id: 'prod-006',
        tenantId,
        categoryId: 'cat-006',
        supplierId: 'sup-002',
        sku: 'SKU-PLT-BND-006',
        barcode: '8901234000106',
        name: 'Pt950 His & Hers Platinum Diamond Love Bands',
        metalType: 'PLATINUM',
        purityKarat: 0.0,
        purityPercent: 95.0,
        grossWeight: 12.500,
        stoneWeight: 0.060,
        netWeight: 12.440,
        makingChargeType: 'FLAT',
        makingChargeValue: 9500.00,
        wastagePercent: 0.0,
        isHallmarked: true,
        huid: 'P950D4412',
        stoneType: 'Diamond Accents',
        stoneCount: 6,
        diamondCaratWeight: 0.300,
        diamondColour: 'G',
        diamondClarity: 'VS1',
        costPrice: 52000.00,
        basePrice: 74000.00,
        isActive: true,
      }
    );

    // 11. Inventory
    this.inventories.push(
      { id: 'inv-001', tenantId, branchId: bandraBranchId, productId: 'prod-001', quantity: 3, minStockAlert: 2, locationBin: 'Vault-A1-Tray-4' },
      { id: 'inv-002', tenantId, branchId: zaveriBranchId, productId: 'prod-001', quantity: 1, minStockAlert: 1, locationBin: 'Safe-Z2' },
      { id: 'inv-003', tenantId, branchId: bandraBranchId, productId: 'prod-002', quantity: 5, minStockAlert: 2, locationBin: 'Display-Ring-Tray-1' },
      { id: 'inv-004', tenantId, branchId: zaveriBranchId, productId: 'prod-002', quantity: 2, minStockAlert: 1, locationBin: 'Safe-Z1' },
      { id: 'inv-005', tenantId, branchId: bandraBranchId, productId: 'prod-003', quantity: 4, minStockAlert: 2, locationBin: 'Vault-B2-Bangles' },
      { id: 'inv-006', tenantId, branchId: zaveriBranchId, productId: 'prod-003', quantity: 3, minStockAlert: 1, locationBin: 'Safe-Z3' },
      { id: 'inv-007', tenantId, branchId: bandraBranchId, productId: 'prod-004', quantity: 25, minStockAlert: 10, locationBin: 'Coin-Locker-1' },
      { id: 'inv-008', tenantId, branchId: zaveriBranchId, productId: 'prod-004', quantity: 50, minStockAlert: 10, locationBin: 'Coin-Vault-Z' },
      { id: 'inv-009', tenantId, branchId: bandraBranchId, productId: 'prod-005', quantity: 8, minStockAlert: 3, locationBin: 'Silver-Section-Shelf-2' },
      { id: 'inv-010', tenantId, branchId: zaveriBranchId, productId: 'prod-005', quantity: 12, minStockAlert: 5, locationBin: 'Silver-Room-Z' },
      { id: 'inv-011', tenantId, branchId: bandraBranchId, productId: 'prod-006', quantity: 6, minStockAlert: 2, locationBin: 'Platinum-Counter-Tray-1' },
      { id: 'inv-012', tenantId, branchId: zaveriBranchId, productId: 'prod-006', quantity: 2, minStockAlert: 1, locationBin: 'Platinum-Safe-Z' }
    );

    // 12. Stock Movements
    this.stockMovements.push(
      {
        id: 'mov-001',
        tenantId,
        branchId: bandraBranchId,
        productId: 'prod-001',
        movementType: 'STOCK_IN',
        quantity: 4,
        grossWeight: 273.800,
        netWeight: 241.000,
        referenceNo: 'INIT-AUDIT-2026',
        reason: 'Opening Vault Audit Verification',
        performedBy: 'Vikramaditya Verma (Owner)',
        createdAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
      },
      {
        id: 'mov-002',
        tenantId,
        branchId: bandraBranchId,
        productId: 'prod-001',
        movementType: 'SALE',
        quantity: -1,
        grossWeight: 68.450,
        netWeight: 60.250,
        referenceNo: 'SM-BND-2026-001',
        reason: 'POS Invoice SM-BND-2026-001',
        performedBy: 'Kavita Solanki (Senior Sales)',
        createdAt: new Date(Date.now() - 2 * 60 * 60 * 1000),
      }
    );

    // 13. Customers
    this.customers.push(
      {
        id: 'cust-001',
        tenantId,
        customerCode: 'CUST-001',
        fullName: 'Rajesh Sharma',
        mobileNumber: '+91 98210 55443',
        whatsAppNumber: '+91 98210 55443',
        email: 'rajesh.sharma@gmail.com',
        dateOfBirth: '1978-04-12',
        anniversary: '2003-11-28',
        category: 'HNI_GOLD',
        totalPurchases: 509149.00,
        totalOutstanding: 0.00,
        notes: 'Very loyal customer, prefers 22K hallmarked heavy sets for wedding and Diwali gifts.',
        tags: ['VIP', 'Wedding Shopper', 'Loyalty Tier: Platinum'],
        isActive: true,
        createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
      },
      {
        id: 'cust-002',
        tenantId,
        customerCode: 'CUST-002',
        fullName: 'Priya Kapoor',
        mobileNumber: '+91 98330 66778',
        whatsAppNumber: '+91 98330 66778',
        email: 'priya.kapoor@outlook.com',
        dateOfBirth: '1991-08-22',
        anniversary: '2019-02-14',
        category: 'DIAMOND_ELITE',
        totalPurchases: 185000.00,
        totalOutstanding: 280000.00,
        notes: 'Passionate about custom solitaire rings and natural Zambian emeralds.',
        tags: ['Diamond Club', 'Custom Orders', 'Loyalty Tier: Diamond'],
        isActive: true,
        createdAt: new Date(Date.now() - 45 * 24 * 60 * 60 * 1000),
      },
      {
        id: 'cust-003',
        tenantId,
        customerCode: 'CUST-003',
        fullName: 'Amit Patel',
        mobileNumber: '+91 98790 11223',
        whatsAppNumber: '+91 98790 11223',
        email: 'amit.patel@patelchem.com',
        dateOfBirth: '1984-12-05',
        category: 'INVESTMENT_BULLION',
        totalPurchases: 392500.00,
        totalOutstanding: 0.00,
        notes: 'Corporate Diwali gifting buyer for 24K 999 gold coins.',
        tags: ['Corporate Gifting', 'Bullion Investor', 'Loyalty Tier: Gold'],
        isActive: true,
        createdAt: new Date(Date.now() - 60 * 24 * 60 * 60 * 1000),
      }
    );

    // 14. Loyalty Accounts
    this.loyaltyAccounts.push(
      { id: 'loy-001', tenantId, customerId: 'cust-001', tier: 'PLATINUM', pointsBalance: 1250, lifetimeEarned: 1450, lifetimeRedeemed: 200 },
      { id: 'loy-002', tenantId, customerId: 'cust-002', tier: 'DIAMOND', pointsBalance: 3400, lifetimeEarned: 3400, lifetimeRedeemed: 0 },
      { id: 'loy-003', tenantId, customerId: 'cust-003', tier: 'GOLD', pointsBalance: 400, lifetimeEarned: 400, lifetimeRedeemed: 0 }
    );

    // 15. Sales Invoices
    this.salesInvoices.push({
      id: 'inv-sale-001',
      tenantId,
      branchId: bandraBranchId,
      customerId: 'cust-001',
      salespersonId: 'user-006',
      invoiceNumber: 'SM-BND-2026-001',
      invoiceDate: new Date(),
      status: 'ISSUED',
      isInterState: false,
      customerName: 'Rajesh Sharma',
      customerPhone: '+91 98210 55443',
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
      paidAmount: 509149.00,
      dueAmount: 0.00,
      paymentStatus: 'PAID',
      items: [
        {
          id: 'item-001',
          productId: 'prod-001',
          productName: '22K Royal Kundan Bridal Haar Set',
          sku: 'SKU-GLD-NK-001',
          metalType: 'GOLD_22K',
          purityKarat: 22.0,
          huid: 'H916A8201',
          grossWeight: 68.450,
          stoneWeight: 8.200,
          netWeight: 60.250,
          metalRateSnapshot: 7015.00,
          metalValue: 422653.75,
          makingChargeType: 'PER_GRAM',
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
      ],
      payments: [
        {
          id: 'pay-001',
          tenantId,
          paymentMethod: 'UPI',
          amount: 200000.00,
          transactionRef: 'UPI/HDFC/628192847192',
          receivedBy: 'Kavita Solanki',
          paymentDate: new Date(),
        },
        {
          id: 'pay-002',
          tenantId,
          paymentMethod: 'CARD',
          amount: 309149.00,
          transactionRef: 'POS-HDFC-TXN-881923',
          bankName: 'HDFC Bank',
          receivedBy: 'Kavita Solanki',
          paymentDate: new Date(),
        },
      ],
    });

    // 16. Repair Jobs
    this.repairJobs.push({
      id: 'rep-001',
      tenantId,
      branchId: bandraBranchId,
      customerId: 'cust-002',
      craftsmanId: 'user-008',
      jobTicketNo: 'REP-2026-042',
      itemDescription: '18K Diamond Solitaire Ring - Prong re-tipping & Rhodium polish',
      metalType: 'GOLD_18K',
      weightReceived: 4.850,
      finalWeight: 4.870,
      problemSummary: 'Prongs loose, claws need re-tipping and mirror rhodium plating.',
      beforePhotoUrl: 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?w=300&q=80',
      estimatedCharge: 3500.00,
      materialCharges: 1200.00,
      labourCharges: 2300.00,
      finalTotal: 3500.00,
      advancePaid: 1000.00,
      balanceDue: 2500.00,
      status: 'IN_PROGRESS',
      receivedDate: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      promisedDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
      notes: 'Customer requires urgent delivery before anniversary on Saturday.',
    });

    // 17. Custom Orders
    this.customOrders.push({
      id: 'ord-001',
      tenantId,
      branchId: bandraBranchId,
      customerId: 'cust-002',
      craftsmanId: 'user-008',
      orderNumber: 'ORD-CUSTOM-019',
      title: 'Bespoke Emerald & Rosecut Diamond Choker',
      description: 'Zambian Emerald central octagon stone surrounded by uncut polki diamonds in 18K gold.',
      referenceImage: 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=400&q=80',
      metalType: 'GOLD_18K',
      estimatedWeight: 45.000,
      stoneDetails: '15 Carats Natural Emerald, 8 Carats Rosecut Polki',
      estimatedPrice: 380000.00,
      advancePaid: 100000.00,
      balanceDue: 280000.00,
      status: 'PRODUCTION',
      orderDate: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      dueDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
      notes: 'CAD model approved by customer on WhatsApp.',
    });

    // 18. Expenses
    this.expenses.push(
      { id: 'exp-001', tenantId, branchId: bandraBranchId, category: 'Hallmarking & BIS Testing', title: 'BIS HUID Laser Assay Testing Fee', amount: 3500.00, paymentMethod: 'UPI', paidTo: 'Mumbai Assay Center', paidBy: 'Ramesh Kulkarni', expenseDate: new Date() },
      { id: 'exp-002', tenantId, branchId: bandraBranchId, category: 'Store Utilities', title: 'Air Conditioning Maintenance & Power', amount: 18500.00, paymentMethod: 'BANK_TRANSFER', paidTo: 'Tata Power / CoolCare', paidBy: 'Deepak Joshi', expenseDate: new Date() }
    );

    // 19. Tasks
    this.tasks.push(
      {
        id: 'task-001',
        tenantId,
        title: 'Monthly Vault Bullion Audit',
        description: 'Physical audit of 22K and 24K bars in Bandra main locker against digital ledger.',
        priority: 'HIGH',
        status: 'IN_PROGRESS',
        dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
        createdById: 'user-002',
        assignedToId: 'user-007',
      },
      {
        id: 'task-002',
        title: 'Inspect Casting of Custom Choker ORD-CUSTOM-019',
        description: 'Inspect prong thickness and stone settings before final stone setting.',
        priority: 'URGENT',
        status: 'PENDING',
        dueDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000),
        createdById: 'user-002',
        assignedToId: 'user-008',
      }
    );

    // 20. Notifications
    this.notifications.push(
      {
        id: 'notif-001',
        tenantId,
        userId: 'user-006',
        type: 'ANNIVERSARY',
        title: 'Customer Anniversary in 2 Days',
        message: 'Rajesh Sharma celebration on 28-Nov. Send personalized wishes & making charge offer.',
        link: '/customers',
        isRead: false,
        createdAt: new Date(),
      },
      {
        id: 'notif-002',
        tenantId,
        userId: 'user-002',
        type: 'LOW_INVENTORY',
        title: 'Low Stock Alert: 22K Bridal Haar',
        message: 'Only 3 units left in Bandra showroom.',
        link: '/inventory',
        isRead: false,
        createdAt: new Date(),
      }
    );

    // 21. WhatsApp Templates
    this.whatsappTemplates.push(
      {
        id: 'tmpl-001',
        tenantId,
        name: 'invoice_ready_notification',
        category: 'UTILITY',
        language: 'en',
        bodyText: 'Namaste {{1}}! Thank you for choosing {{2}}. Your GST tax invoice #{{3}} for {{4}} is attached. We look forward to seeing you again!',
        variables: ['customer_name', 'store_name', 'invoice_no', 'amount'],
        status: 'APPROVED',
      },
      {
        id: 'tmpl-002',
        tenantId,
        name: 'repair_status_ready',
        category: 'UTILITY',
        language: 'en',
        bodyText: 'Namaste {{1}}, your jewellery repair job {{2}} is ready for pickup at our {{3}} store!',
        variables: ['customer_name', 'ticket_no', 'branch_name'],
        status: 'APPROVED',
      },
      {
        id: 'tmpl-003',
        tenantId,
        name: 'live_gold_rate_alert',
        category: 'MARKETING',
        language: 'en',
        bodyText: 'Today’s Gold Bullion Rate at {{1}}: 22K Hallmarked Gold is {{2}}/gm. Visit us today for festival savings!',
        variables: ['store_name', 'rate_per_gram'],
        status: 'APPROVED',
      }
    );

    // 22. WhatsApp Message History
    this.whatsappMessages.push({
      id: 'msg-001',
      tenantId,
      customerId: 'cust-001',
      recipientPhone: '+91 98210 55443',
      direction: 'OUTBOUND',
      messageType: 'template',
      templateName: 'invoice_ready_notification',
      content: 'Namaste Rajesh Sharma! Thank you for choosing Swarna Mahal Jewellers. Your GST tax invoice #SM-BND-2026-001 for ₹5,09,149.00 is attached.',
      status: 'DELIVERED',
      sentAt: new Date(),
    });
  }
}
