'use client';

import React, { useState, useEffect } from 'react';
import {
  Search,
  Barcode,
  Plus,
  Trash2,
  Printer,
  CreditCard,
  Banknote,
  QrCode,
  ArrowRightLeft,
  CheckCircle2,
  Sparkles,
  Store,
  User,
  X,
} from 'lucide-react';
import { apiRequest, formatCurrencyINR, formatWeightGrams } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function PosBillingPage() {
  const { business, activeBranch, user } = useAuth();

  // State
  const [products, setProducts] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [metalRates, setMetalRates] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [isWalkIn, setIsWalkIn] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerPhone, setCustomerPhone] = useState('');
  const [customerName, setCustomerName] = useState('Walk-in Customer');

  // Cart
  const [cart, setCart] = useState<any[]>([]);
  const [isInterState, setIsInterState] = useState(false);
  const [oldGoldExchangeValue, setOldGoldExchangeValue] = useState<number>(0);
  const [invoiceDiscount, setInvoiceDiscount] = useState<number>(0);

  // Payments
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'UPI' | 'CARD' | 'BANK_TRANSFER' | 'CREDIT'>('UPI');
  const [transactionRef, setTransactionRef] = useState('');

  // Success Modal & Printable Invoice
  const [completedInvoice, setCompletedInvoice] = useState<any>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Load initial catalog & rates
  useEffect(() => {
    async function initPos() {
      try {
        const [prodRes, custRes, ratesRes] = await Promise.all([
          apiRequest('/products'),
          apiRequest('/customers'),
          apiRequest('/metal-rates/latest'),
        ]);

        if (prodRes.success) setProducts(prodRes.data);
        if (custRes.success) setCustomers(custRes.data);
        if (ratesRes.success) setMetalRates(ratesRes.data);
      } catch (err) {
        console.error('POS initialization error:', err);
      }
    }
    initPos();
  }, []);

  // Quick Add Item to Cart
  function addToCart(prod: any) {
    const liveRate =
      metalRates.find((m) => m.metalType === prod.metalType)?.ratePerGram ||
      (prod.metalType === 'GOLD_24K' ? 7650 : prod.metalType === 'GOLD_22K' ? 7015 : 5740);

    const existingIndex = cart.findIndex((i) => i.productId === prod.id);
    if (existingIndex > -1) {
      const updated = [...cart];
      updated[existingIndex].qty += 1;
      setCart(updated);
      return;
    }

    const newItem = {
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      barcode: prod.barcode,
      metalType: prod.metalType,
      purityKarat: Number(prod.purityKarat || 22),
      huid: prod.huid || 'HALLMARKED',
      grossWeight: Number(prod.grossWeight || 10),
      stoneWeight: Number(prod.stoneWeight || 0),
      netWeight: Number(prod.netWeight || 10),
      metalRateSnapshot: liveRate,
      makingChargeType: prod.makingChargeType || 'PER_GRAM',
      makingChargeRate: Number(prod.makingChargeValue || 450),
      wastagePercent: Number(prod.wastagePercent || 0),
      stoneCharges: 0,
      discountAmount: 0,
      qty: 1,
    };

    setCart([...cart, newItem]);
  }

  function removeFromCart(index: number) {
    const updated = [...cart];
    updated.splice(index, 1);
    setCart(updated);
  }

  // Calculate Single Cart Item
  function computeItem(item: any) {
    const net = Math.max(0, item.grossWeight - item.stoneWeight);
    const metalVal = net * item.metalRateSnapshot;
    const wastageVal = metalVal * (item.wastagePercent / 100);

    let makingVal = 0;
    if (item.makingChargeType === 'PER_GRAM') {
      makingVal = item.grossWeight * item.makingChargeRate;
    } else if (item.makingChargeType === 'PERCENTAGE') {
      makingVal = metalVal * (item.makingChargeRate / 100);
    } else {
      makingVal = item.makingChargeRate;
    }

    const rawTaxable = metalVal + wastageVal + makingVal + (item.stoneCharges || 0) - (item.discountAmount || 0);
    const taxable = Math.max(0, rawTaxable) * (item.qty || 1);

    const gstRate = 3.0; // 3% standard in India
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    if (isInterState) {
      igst = taxable * 0.03;
    } else {
      cgst = taxable * 0.015;
      sgst = taxable * 0.015;
    }

    const total = taxable + cgst + sgst + igst;

    return {
      netWeight: net,
      metalVal,
      wastageVal,
      makingVal,
      taxable,
      cgst,
      sgst,
      igst,
      total,
    };
  }

  // Cart Totals
  const totals = cart.reduce(
    (acc, item) => {
      const c = computeItem(item);
      acc.grossWeight += item.grossWeight * (item.qty || 1);
      acc.netWeight += c.netWeight * (item.qty || 1);
      acc.taxable += c.taxable;
      acc.cgst += c.cgst;
      acc.sgst += c.sgst;
      acc.igst += c.igst;
      acc.rawTotal += c.total;
      return acc;
    },
    { grossWeight: 0, netWeight: 0, taxable: 0, cgst: 0, sgst: 0, igst: 0, rawTotal: 0 }
  );

  const discountedTaxable = Math.max(0, totals.taxable - invoiceDiscount);
  const totalTax = isInterState
    ? discountedTaxable * 0.03
    : discountedTaxable * 0.03;
  const grandTotal = Math.round(discountedTaxable + totalTax);
  const netPayable = Math.max(0, grandTotal - oldGoldExchangeValue);

  // Submit Invoice to Backend
  async function handleCheckout() {
    if (cart.length === 0) return;
    setIsSubmitting(true);

    try {
      const payload = {
        branchId: activeBranch?.id,
        customerId: isWalkIn ? undefined : selectedCustomer?.id,
        customerName: isWalkIn ? customerName : selectedCustomer?.fullName,
        customerPhone: isWalkIn ? customerPhone || '+91 98000 00000' : selectedCustomer?.mobileNumber,
        isInterState,
        oldGoldExchangeValue,
        items: cart.map((i) => ({
          productId: i.productId,
          productName: i.productName,
          sku: i.sku,
          metalType: i.metalType,
          purityKarat: i.purityKarat,
          huid: i.huid,
          grossWeight: i.grossWeight,
          stoneWeight: i.stoneWeight,
          netWeight: i.grossWeight - i.stoneWeight,
          metalRateSnapshot: i.metalRateSnapshot,
          makingChargeType: i.makingChargeType,
          makingChargeRate: i.makingChargeRate,
          wastagePercent: i.wastagePercent,
          stoneCharges: i.stoneCharges,
          discountAmount: i.discountAmount,
        })),
        payments: [
          {
            paymentMethod,
            amount: netPayable,
            transactionRef: transactionRef || `POS-${Date.now().toString().slice(-6)}`,
          },
        ],
      };

      const res = await apiRequest('/sales/invoices', {
        method: 'POST',
        body: JSON.stringify(payload),
      });

      if (res.success) {
        setCompletedInvoice(res.data);
        setCart([]);
        setOldGoldExchangeValue(0);
        setInvoiceDiscount(0);
      }
    } catch (err: any) {
      alert(`POS Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  }

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.barcode.includes(searchQuery)
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-6.5rem)]">
      {/* LEFT COLUMN: Product Catalog & Fast Search (7 cols) */}
      <div className="lg:col-span-7 flex flex-col h-full bg-white rounded-2xl border border-border shadow-subtle overflow-hidden">
        {/* Search & Fast Scanner Bar */}
        <div className="p-4 border-b border-border bg-neutral-50/50 flex items-center gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search jewellery by Name, SKU or scan Barcode (e.g. 8901234000101)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-border rounded-xl pl-9 pr-4 py-2 text-xs font-medium text-neutral-800 placeholder-neutral-400 focus:outline-none focus:ring-2 focus:ring-gold-500"
            />
          </div>

          <div className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gold-100/70 border border-gold-200 text-gold-800 text-xs font-bold">
            <Barcode className="w-4 h-4 text-gold-700" />
            <span>Scanner Ready</span>
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
          {filteredProducts.map((p) => {
            const liveRate =
              metalRates.find((m) => m.metalType === p.metalType)?.ratePerGram || 7015;

            return (
              <div
                key={p.id}
                onClick={() => addToCart(p)}
                className="p-3.5 rounded-xl border border-border hover:border-gold-500 hover:shadow-gold bg-white cursor-pointer transition-all flex flex-col justify-between group"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-neutral-100 text-neutral-700 group-hover:bg-gold-100 group-hover:text-gold-800">
                      {p.metalType}
                    </span>
                    <span className="text-[10px] text-neutral-400 font-mono">{p.sku}</span>
                  </div>

                  <div className="font-bold text-xs text-neutral-900 mt-2 line-clamp-1 group-hover:text-gold-700">
                    {p.name}
                  </div>
                  <div className="text-[11px] text-neutral-500 mt-0.5">
                    Gross: <strong className="text-neutral-800">{p.grossWeight}g</strong> • Net:{' '}
                    <strong className="text-neutral-800">{p.netWeight}g</strong>
                  </div>
                </div>

                <div className="mt-3 pt-2.5 border-t border-neutral-100 flex items-center justify-between">
                  <div>
                    <div className="text-[10px] text-neutral-400">Est. Price</div>
                    <div className="text-xs font-extrabold text-neutral-900">
                      {formatCurrencyINR(p.basePrice)}
                    </div>
                  </div>
                  <button className="w-7 h-7 rounded-lg bg-neutral-100 group-hover:bg-gold-600 group-hover:text-white text-neutral-700 flex items-center justify-center transition-colors">
                    <Plus className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* RIGHT COLUMN: POS Cart & Instant Calculation & Tax Summary (5 cols) */}
      <div className="lg:col-span-5 flex flex-col h-full bg-white rounded-2xl border border-border shadow-subtle overflow-hidden">
        {/* Customer Header */}
        <div className="p-3.5 border-b border-border bg-neutral-50/60">
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-gold-600" /> Customer Information
            </span>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsWalkIn(!isWalkIn)}
                className={`text-[11px] px-2.5 py-1 rounded-lg font-bold transition-all ${
                  isWalkIn ? 'bg-gold-600 text-white' : 'bg-neutral-200 text-neutral-700'
                }`}
              >
                {isWalkIn ? 'Walk-in Customer' : 'Registered CRM Client'}
              </button>
            </div>
          </div>

          {!isWalkIn ? (
            <select
              value={selectedCustomer?.id || ''}
              onChange={(e) => {
                const c = customers.find((cust) => cust.id === e.target.value);
                setSelectedCustomer(c);
              }}
              className="w-full text-xs bg-white border border-border rounded-xl px-3 py-2 font-medium text-neutral-800 focus:outline-none focus:ring-1 focus:ring-gold-500"
            >
              <option value="">-- Choose Registered Customer --</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.mobileNumber}) • Points: {c.loyaltyPoints || 0}
                </option>
              ))}
            </select>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Customer Name"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="bg-white border border-border rounded-lg px-2.5 py-1.5 text-xs font-medium"
              />
              <input
                type="text"
                placeholder="Mobile (e.g. +91 98200...)"
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="bg-white border border-border rounded-lg px-2.5 py-1.5 text-xs font-medium"
              />
            </div>
          )}
        </div>

        {/* Cart Item Rows */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2.5">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-neutral-400 text-xs">
              <Sparkles className="w-8 h-8 text-neutral-300 mb-2" />
              <span>Cart is empty. Select items from left catalog to bill.</span>
            </div>
          ) : (
            cart.map((item, idx) => {
              const comp = computeItem(item);
              return (
                <div key={idx} className="p-3 rounded-xl border border-border bg-neutral-50/40 text-xs space-y-2">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="font-bold text-neutral-900">{item.productName}</div>
                      <div className="text-[10px] text-neutral-500">
                        {item.sku} • HUID: <span className="font-semibold text-neutral-700">{item.huid}</span>
                      </div>
                    </div>
                    <button
                      onClick={() => removeFromCart(idx)}
                      className="text-neutral-400 hover:text-red-600 p-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {/* Weights and Rates Details */}
                  <div className="grid grid-cols-4 gap-1.5 text-[10px] bg-white p-2 rounded-lg border border-neutral-100">
                    <div>
                      <span className="text-neutral-400 block">Gross Wt</span>
                      <strong className="text-neutral-800">{item.grossWeight}g</strong>
                    </div>
                    <div>
                      <span className="text-neutral-400 block">Net Wt</span>
                      <strong className="text-neutral-800">{comp.netWeight.toFixed(3)}g</strong>
                    </div>
                    <div>
                      <span className="text-neutral-400 block">Rate/g</span>
                      <strong className="text-neutral-800">₹{item.metalRateSnapshot}</strong>
                    </div>
                    <div>
                      <span className="text-neutral-400 block">Making/g</span>
                      <strong className="text-neutral-800">₹{item.makingChargeRate}</strong>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs pt-1 border-t border-neutral-100 font-bold">
                    <span className="text-neutral-500 text-[11px]">Item Total (incl. 3% GST):</span>
                    <span className="text-neutral-900">{formatCurrencyINR(comp.total)}</span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Financial Summary & GST Calculations */}
        <div className="p-4 border-t border-border bg-neutral-50/80 space-y-2 text-xs">
          <div className="flex items-center justify-between text-neutral-600">
            <span>Taxable Amount</span>
            <span className="font-semibold">{formatCurrencyINR(totals.taxable)}</span>
          </div>

          <div className="flex items-center justify-between text-neutral-600">
            <span>
              Jewellery GST (3% {isInterState ? 'IGST' : 'CGST 1.5% + SGST 1.5%'})
            </span>
            <span className="font-semibold text-neutral-800">
              +{formatCurrencyINR(totalTax)}
            </span>
          </div>

          {/* Old Gold Exchange Deductions */}
          <div className="flex items-center justify-between">
            <span className="text-neutral-700 flex items-center gap-1 font-semibold">
              <ArrowRightLeft className="w-3 h-3 text-gold-600" /> Old Gold Exchange Value
            </span>
            <input
              type="number"
              value={oldGoldExchangeValue || ''}
              onChange={(e) => setOldGoldExchangeValue(Number(e.target.value) || 0)}
              placeholder="₹ 0"
              className="w-24 text-right bg-white border border-border rounded-lg px-2 py-0.5 text-xs font-bold text-emerald-600"
            />
          </div>

          <div className="pt-2 border-t border-border flex items-center justify-between">
            <div>
              <span className="text-xs font-extrabold text-neutral-900 block">Net Payable</span>
              <span className="text-[10px] text-neutral-500">
                Gross: {formatWeightGrams(totals.grossWeight)} • Net: {formatWeightGrams(totals.netWeight)}
              </span>
            </div>
            <div className="text-xl font-extrabold text-neutral-900">
              {formatCurrencyINR(netPayable)}
            </div>
          </div>

          {/* Payment Method Selector */}
          <div className="grid grid-cols-4 gap-1.5 pt-2">
            {[
              { id: 'UPI', label: 'UPI / QR', icon: QrCode },
              { id: 'CARD', label: 'Card POS', icon: CreditCard },
              { id: 'CASH', label: 'Cash', icon: Banknote },
              { id: 'BANK_TRANSFER', label: 'NEFT/RTGS', icon: Store },
            ].map((p) => {
              const Icon = p.icon;
              return (
                <button
                  key={p.id}
                  onClick={() => setPaymentMethod(p.id as any)}
                  className={`py-1.5 px-2 rounded-lg text-[10px] font-bold flex flex-col items-center gap-1 border transition-all ${
                    paymentMethod === p.id
                      ? 'bg-gold-50 border-gold-600 text-gold-800 shadow-sm'
                      : 'bg-white border-border text-neutral-600 hover:bg-neutral-50'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{p.label}</span>
                </button>
              );
            })}
          </div>

          {/* Checkout & Bill Button */}
          <button
            onClick={handleCheckout}
            disabled={cart.length === 0 || isSubmitting}
            className="w-full mt-2 py-3 rounded-xl bg-gold-600 hover:bg-gold-700 disabled:bg-neutral-300 text-white font-extrabold text-sm shadow-gold flex items-center justify-center gap-2 transition-all"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>
              {isSubmitting ? 'Generating Tax Invoice...' : `Bill & Issue Invoice (${formatCurrencyINR(netPayable)})`}
            </span>
          </button>
        </div>
      </div>

      {/* COMPLETED TAX INVOICE PRINT MODAL */}
      {completedInvoice && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            {/* Modal Actions */}
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                <span className="font-extrabold text-base text-neutral-900">
                  Tax Invoice Issued: {completedInvoice.invoiceNumber}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Tax Invoice (A4)</span>
                </button>
                <button
                  onClick={() => setCompletedInvoice(null)}
                  className="p-1 rounded-lg hover:bg-neutral-100 text-neutral-500"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Tax Invoice Printable Document */}
            <div className="p-6 border border-neutral-200 rounded-xl bg-white text-xs text-neutral-900 space-y-4 font-sans">
              {/* Header Details */}
              <div className="flex justify-between items-start pb-4 border-b border-neutral-300">
                <div>
                  <h2 className="text-base font-extrabold tracking-tight text-neutral-950 uppercase">
                    {business?.legalName || 'Swarna Mahal Jewellers Pvt Ltd'}
                  </h2>
                  <div className="text-[11px] text-neutral-600">
                    {activeBranch?.address || 'Shop 101, Luxury Arcade, Hill Road, Bandra West, Mumbai 400050'}
                  </div>
                  <div className="text-[11px] font-semibold text-neutral-800 mt-0.5">
                    GSTIN: <strong>{activeBranch?.gstin || '27AABCS1429B1Z5'}</strong> • State: Maharashtra (27)
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-xs font-bold uppercase text-gold-700">GST TAX INVOICE</div>
                  <div className="text-sm font-extrabold text-neutral-950 mt-0.5">
                    #{completedInvoice.invoiceNumber}
                  </div>
                  <div className="text-[11px] text-neutral-500">
                    Date: {new Date(completedInvoice.invoiceDate).toLocaleDateString('en-IN')}
                  </div>
                </div>
              </div>

              {/* Customer Info */}
              <div className="grid grid-cols-2 gap-4 text-[11px] pb-3 border-b border-neutral-200">
                <div>
                  <span className="text-neutral-400 block font-semibold uppercase text-[10px]">Billed To:</span>
                  <div className="font-bold text-neutral-900 text-xs">{completedInvoice.customerName}</div>
                  <div className="text-neutral-600">Phone: {completedInvoice.customerPhone}</div>
                  <div className="text-neutral-600">{completedInvoice.customerAddress}</div>
                </div>

                <div className="text-right">
                  <span className="text-neutral-400 block font-semibold uppercase text-[10px]">Showroom Branch:</span>
                  <div className="font-bold text-neutral-900">{activeBranch?.name}</div>
                  <div className="text-neutral-600">Sales Consultant: {user?.fullName}</div>
                  <div className="text-neutral-600">Hallmarking: BIS Certified 916 / 750 / 999</div>
                </div>
              </div>

              {/* Items Table */}
              <table className="w-full text-left border-collapse text-[11px]">
                <thead>
                  <tr className="border-b border-neutral-300 bg-neutral-50 font-bold text-neutral-700">
                    <th className="py-2 px-2">Description / HUID</th>
                    <th className="py-2 px-2 text-right">Gross Wt</th>
                    <th className="py-2 px-2 text-right">Net Wt</th>
                    <th className="py-2 px-2 text-right">Rate/g</th>
                    <th className="py-2 px-2 text-right">Making</th>
                    <th className="py-2 px-2 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-200">
                  {completedInvoice.items.map((it: any, i: number) => (
                    <tr key={i}>
                      <td className="py-2 px-2 font-medium">
                        <div>{it.productName}</div>
                        <div className="text-[10px] text-neutral-400 font-mono">
                          HUID: {it.huid || 'H916A8201'} • {it.metalType}
                        </div>
                      </td>
                      <td className="py-2 px-2 text-right">{it.grossWeight}g</td>
                      <td className="py-2 px-2 text-right">{it.netWeight}g</td>
                      <td className="py-2 px-2 text-right">₹{it.metalRateSnapshot}</td>
                      <td className="py-2 px-2 text-right">₹{it.makingChargesTotal}</td>
                      <td className="py-2 px-2 text-right font-bold">{formatCurrencyINR(it.taxableAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Financial Totals */}
              <div className="pt-2 border-t border-neutral-300 flex justify-end">
                <div className="w-64 space-y-1.5 text-[11px]">
                  <div className="flex justify-between text-neutral-600">
                    <span>Taxable Subtotal:</span>
                    <span>{formatCurrencyINR(completedInvoice.subTotalTaxable)}</span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>CGST (1.5%):</span>
                    <span>+{formatCurrencyINR(completedInvoice.cgstAmount)}</span>
                  </div>
                  <div className="flex justify-between text-neutral-600">
                    <span>SGST (1.5%):</span>
                    <span>+{formatCurrencyINR(completedInvoice.sgstAmount)}</span>
                  </div>
                  {completedInvoice.oldGoldExchangeValue > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Old Gold Exchange:</span>
                      <span>-{formatCurrencyINR(completedInvoice.oldGoldExchangeValue)}</span>
                    </div>
                  )}
                  <div className="flex justify-between text-xs font-extrabold text-neutral-900 pt-1.5 border-t border-neutral-300">
                    <span>Grand Total:</span>
                    <span>{formatCurrencyINR(completedInvoice.netPayable)}</span>
                  </div>
                </div>
              </div>

              {/* Terms */}
              <div className="pt-4 border-t border-neutral-200 text-[10px] text-neutral-500 leading-relaxed">
                <strong>Terms & Conditions:</strong>
                <div>1. BIS Hallmarked gold jewellery as per Government of India standards.</div>
                <div>2. Making charges are non-refundable. All disputes subject to Mumbai jurisdiction.</div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
