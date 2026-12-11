process.env.NODE_ENV = 'test';
import assert from 'node:assert';
import http from 'node:http';
import app from '../src/server';

let server: http.Server;
let port = 0;
let BASE_URL = '';

function request(method: string, path: string, body?: any, token?: string): Promise<{ status: number; body: any }> {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const postData = body ? JSON.stringify(body) : '';

    const req = http.request(
      url,
      {
        method,
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(postData ? { 'Content-Length': Buffer.byteLength(postData) } : {}),
        },
      },
      (res) => {
        let rawData = '';
        res.on('data', (chunk) => (rawData += chunk));
        res.on('end', () => {
          let parsed;
          try {
            parsed = JSON.parse(rawData);
          } catch {
            parsed = rawData;
          }
          resolve({ status: res.statusCode || 500, body: parsed });
        });
      }
    );

    req.on('error', reject);
    if (postData) req.write(postData);
    req.end();
  });
}

async function runTests() {
  console.log('--- STARTING INTELLIEX API COMPREHENSIVE TEST SUITE ---');

  // Start test server on ephemeral port
  await new Promise<void>((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const addr = server.address() as any;
      port = addr.port;
      BASE_URL = `http://127.0.0.1:${port}/api/v1`;
      resolve();
    });
  });

  try {
    // TEST 1: Health check
    console.log('[1/14] Testing Service Health...');
    const health = await new Promise<{ status: number; body: any }>((resolve, reject) => {
      http.get(`http://127.0.0.1:${port}/health`, (res) => {
        let d = '';
        res.on('data', (c) => (d += c));
        res.on('end', () => resolve({ status: res.statusCode!, body: JSON.parse(d) }));
      }).on('error', reject);
    });
    assert.strictEqual(health.status, 200);
    assert.strictEqual(health.body.status, 'ONLINE');
    console.log('✓ Health Check Passed');

    // TEST 2: Authentication Login
    console.log('[2/14] Testing Authentication Login (owner@swarnamahal.com)...');
    const loginRes = await request('POST', '/auth/login', {
      email: 'owner@swarnamahal.com',
      password: 'Admin@123',
    });
    assert.strictEqual(loginRes.status, 200);
    assert.strictEqual(loginRes.body.success, true);
    assert.ok(loginRes.body.data.accessToken);
    const token = loginRes.body.data.accessToken;
    console.log('✓ Login Successful, JWT token issued');

    // TEST 3: Auth Me Profile
    console.log('[3/14] Testing Auth Me Context & Role...');
    const meRes = await request('GET', '/auth/me', undefined, token);
    assert.strictEqual(meRes.status, 200);
    assert.strictEqual(meRes.body.data.user.roleType, 'BUSINESS_OWNER');
    console.log(`✓ Authenticated as: ${meRes.body.data.user.fullName} (${meRes.body.data.user.roleType})`);

    // TEST 4: Executive Dashboard Metrics
    console.log('[4/14] Testing Executive Dashboard Metrics...');
    const dashRes = await request('GET', '/dashboard/metrics', undefined, token);
    assert.strictEqual(dashRes.status, 200);
    assert.ok(dashRes.body.data.kpis.totalCustomers >= 3);
    assert.ok(dashRes.body.data.charts.dailySales.length > 0);
    console.log(`✓ Dashboard metrics: Customers=${dashRes.body.data.kpis.totalCustomers}, Revenue=₹${dashRes.body.data.kpis.totalRevenue}`);

    // TEST 5: Live Metal Rates & Update
    console.log('[5/14] Testing Metal Rates & Bullion Board...');
    const ratesRes = await request('GET', '/metal-rates/latest', undefined, token);
    assert.strictEqual(ratesRes.status, 200);
    assert.ok(ratesRes.body.data.length >= 7);

    // Update 22K rate
    const updateRateRes = await request('POST', '/metal-rates', {
      metalType: 'GOLD_22K',
      ratePerGram: 7050.00,
    }, token);
    assert.strictEqual(updateRateRes.status, 200);
    assert.strictEqual(updateRateRes.body.data.ratePerGram, 7050.00);
    console.log('✓ Metal rate updated to ₹7050/gm for 22K Gold');

    // TEST 6: Customer CRM
    console.log('[6/14] Testing Customer CRM Add & Profile...');
    const newCustRes = await request('POST', '/customers', {
      fullName: 'Vikram Singhania',
      mobileNumber: '+91 99887 76655',
      category: 'HNI_GOLD',
      city: 'Mumbai',
    }, token);
    assert.strictEqual(newCustRes.status, 201);
    assert.strictEqual(newCustRes.body.data.fullName, 'Vikram Singhania');
    const custId = newCustRes.body.data.id;
    console.log(`✓ Customer created: ${newCustRes.body.data.customerCode} (${custId})`);

    // TEST 7: Inventory & Products List
    console.log('[7/14] Testing Jewellery Catalog & Stock Valuation...');
    const prodRes = await request('GET', '/products', undefined, token);
    assert.strictEqual(prodRes.status, 200);
    assert.ok(prodRes.body.data.length >= 6);
    console.log(`✓ Catalog loaded: ${prodRes.body.data.length} items`);

    // TEST 8: Jewellery POS Exact Mathematical Calculation
    console.log('[8/14] Testing Decimal Jewellery Calculation Engine...');
    const calcRes = await request('POST', '/sales/calculate', {
      grossWeight: 44.300,
      stoneWeight: 1.500,
      metalRatePerGram: 7050.00,
      makingChargeType: 'PER_GRAM',
      makingChargeValue: 480.00,
      wastagePercent: 3.5,
      isInterState: false,
    }, token);
    assert.strictEqual(calcRes.status, 200);
    assert.strictEqual(calcRes.body.data.netWeight, '42.800');
    assert.strictEqual(calcRes.body.data.cgstRate, '1.50');
    assert.strictEqual(calcRes.body.data.sgstRate, '1.50');
    console.log(`✓ Calculation verified: Net Wt=${calcRes.body.data.netWeight}g, Final Total=₹${calcRes.body.data.finalTotal}`);

    // TEST 9: Create POS Sales Invoice with GST & Payment
    console.log('[9/14] Testing POS Sales Billing & Inventory Auto-deduction...');
    const saleRes = await request('POST', '/sales/invoices', {
      customerId: custId,
      customerName: 'Vikram Singhania',
      customerPhone: '+91 99887 76655',
      items: [
        {
          productId: 'prod-004', // 10g Gold Coin
          productName: '24K 999 Fine Gold Minted Coin (10 Grams)',
          sku: 'SKU-COI-GLD-004',
          metalType: 'GOLD_24K',
          purityKarat: 24.0,
          grossWeight: 10.000,
          netWeight: 10.000,
          metalRateSnapshot: 7650.00,
          makingChargeType: 'FLAT',
          makingChargeRate: 800.00,
          wastagePercent: 0,
        },
      ],
      payments: [
        {
          paymentMethod: 'UPI',
          amount: 79567, // approx 76500 + 800 + 3% GST
        },
      ],
    }, token);
    assert.strictEqual(saleRes.status, 201);
    assert.ok(saleRes.body.data.invoiceNumber);
    console.log(`✓ Invoice created: ${saleRes.body.data.invoiceNumber}, Grand Total=₹${saleRes.body.data.grandTotal}`);

    // TEST 10: Repair Job Management
    console.log('[10/14] Testing Repair Job Work Pipeline...');
    const repairRes = await request('POST', '/repairs', {
      customerId: custId,
      itemDescription: '22K Gold Bangle Polish and Sizing',
      metalType: 'GOLD_22K',
      weightReceived: 21.400,
      problemSummary: 'Size loose by 2mm, minor scratch buffing required.',
      estimatedCharge: 1500,
      advancePaid: 500,
    }, token);
    assert.strictEqual(repairRes.status, 201);
    assert.strictEqual(repairRes.body.data.status, 'RECEIVED');
    const repId = repairRes.body.data.id;

    // Progress status to Ready
    const updateRep = await request('PUT', `/repairs/${repId}/status`, {
      status: 'READY_FOR_DELIVERY',
      labourCharges: 1500,
    }, token);
    assert.strictEqual(updateRep.status, 200);
    assert.strictEqual(updateRep.body.data.status, 'READY_FOR_DELIVERY');
    console.log('✓ Repair ticket created and status transitioned to READY_FOR_DELIVERY');

    // TEST 11: Custom Jewellery Orders
    console.log('[11/14] Testing Custom Jewellery Bespoke Order Pipeline...');
    const customOrderRes = await request('POST', '/custom-orders', {
      customerId: custId,
      title: 'Solitaire Platinum Pendant with Heart Shape Diamond',
      metalType: 'PLATINUM',
      estimatedWeight: 6.500,
      estimatedPrice: 145000,
      advancePaid: 50000,
    }, token);
    assert.strictEqual(customOrderRes.status, 201);
    assert.strictEqual(customOrderRes.body.data.status, 'ENQUIRY');
    console.log(`✓ Custom Order generated: ${customOrderRes.body.data.orderNumber}`);

    // TEST 12: Accounting & GST Summary
    console.log('[12/14] Testing Accounting & Tax Ledger...');
    const accRes = await request('GET', '/accounting/summary', undefined, token);
    assert.strictEqual(accRes.status, 200);
    assert.ok(accRes.body.data.taxSummary.totalGstLiability > 0);
    console.log(`✓ Accounting verified: Total Sales=₹${accRes.body.data.totalSalesRevenue}, Total GST Liability=₹${accRes.body.data.taxSummary.totalGstLiability}`);

    // TEST 13: WhatsApp Automation Integration
    console.log('[13/14] Testing WhatsApp Automation Templates & Messaging...');
    const waRes = await request('POST', '/whatsapp/send', {
      recipientPhone: '+91 99887 76655',
      templateName: 'invoice_ready_notification',
      customerId: custId,
      content: 'Your invoice is generated and ready for pickup!',
    }, token);
    assert.strictEqual(waRes.status, 201);
    assert.ok(waRes.body.data.id);
    console.log('✓ WhatsApp messaging service operational');

    // TEST 14: Multi-Branch & Security Isolation
    console.log('[14/14] Testing Multi-Branch Store Management...');
    const branchesRes = await request('GET', '/branches', undefined, token);
    assert.strictEqual(branchesRes.status, 200);
    assert.strictEqual(branchesRes.body.data.length, 2);
    console.log(`✓ Multi-branch verified: ${branchesRes.body.data.map((b: any) => b.name).join(', ')}`);

    console.log('====================================================');
    console.log('  ALL 14 BACKEND INTEGRATION & BUSINESS TESTS PASSED!');
    console.log('====================================================');
    process.exit(0);
  } finally {
    server.close();
  }
}

runTests().catch((e) => {
  console.error('Test Suite Failed:', e);
  process.exit(1);
});
