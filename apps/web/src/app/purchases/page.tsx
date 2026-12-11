'use client';

import React, { useState, useEffect } from 'react';
import {
  Truck,
  Plus,
  Building2,
  DollarSign,
  PackageCheck,
  Search,
  X,
} from 'lucide-react';
import { apiRequest, formatCurrencyINR } from '@/lib/api';

export default function PurchasesPage() {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [supplierId, setSupplierId] = useState('');
  const [supplierInvoiceNo, setSupplierInvoiceNo] = useState('');
  const [itemName, setItemName] = useState('');
  const [grossWeight, setGrossWeight] = useState(100);
  const [netWeight, setNetWeight] = useState(100);
  const [ratePerGram, setRatePerGram] = useState(7000);
  const [paidAmount, setPaidAmount] = useState(0);

  async function loadPurchases() {
    setIsLoading(true);
    try {
      const [purRes, supRes] = await Promise.all([
        apiRequest('/purchases'),
        apiRequest('/suppliers'),
      ]);
      if (purRes.success) setPurchases(purRes.data);
      if (supRes.success) setSuppliers(supRes.data);
    } catch (err) {
      console.error('Failed to load purchases', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadPurchases();
  }, []);

  async function handleAddPurchase(e: React.FormEvent) {
    e.preventDefault();
    const subTotal = netWeight * ratePerGram;
    const gstAmount = Math.round(subTotal * 0.03);
    const grandTotal = subTotal + gstAmount;

    try {
      const res = await apiRequest('/purchases', {
        method: 'POST',
        body: JSON.stringify({
          supplierId,
          supplierInvoiceNo,
          subTotal,
          gstAmount,
          grandTotal,
          paidAmount: Number(paidAmount),
          items: [
            {
              itemName,
              metalType: 'GOLD_22K',
              grossWeight: Number(grossWeight),
              netWeight: Number(netWeight),
              ratePerGram: Number(ratePerGram),
              totalAmount: grandTotal,
            },
          ],
        }),
      });

      if (res.success) {
        alert(res.message);
        setShowAddModal(false);
        loadPurchases();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
              Supplier Purchases & Inward Stock
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-100 text-gold-800 border border-gold-200">
              Procurement & Vendor Ledger
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Raw gold bar inwards, finished hallmarked jewellery consignments, supplier GST bills, and payables.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold text-xs shadow-gold transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Purchase Inward</span>
        </button>
      </div>

      {/* Purchases Table */}
      <div className="bg-white rounded-2xl border border-border shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-neutral-50/80 font-bold text-neutral-600">
                <th className="py-3 px-4">Purchase Bill #</th>
                <th className="py-3 px-4">Supplier / Manufacturer</th>
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4 text-right">Subtotal</th>
                <th className="py-3 px-4 text-right">GST</th>
                <th className="py-3 px-4 text-right">Grand Total</th>
                <th className="py-3 px-4 text-right">Paid</th>
                <th className="py-3 px-4 text-right">Balance Due</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {purchases.map((p) => (
                <tr key={p.id} className="hover:bg-neutral-50/60 transition-colors">
                  <td className="py-3.5 px-4 font-mono font-bold text-neutral-900">
                    <div>{p.purchaseNo}</div>
                    <div className="text-[10px] text-neutral-400 font-normal">
                      Vendor Inv: {p.supplierInvoiceNo}
                    </div>
                  </td>
                  <td className="py-3.5 px-4 font-semibold text-neutral-800">
                    {p.supplierName}
                  </td>
                  <td className="py-3.5 px-4 text-neutral-500 font-mono text-[11px]">
                    {new Date(p.purchaseDate).toLocaleDateString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4 text-right font-medium text-neutral-700">
                    {formatCurrencyINR(p.subTotal)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-medium text-neutral-700">
                    {formatCurrencyINR(p.gstAmount)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-extrabold text-neutral-900">
                    {formatCurrencyINR(p.grandTotal)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-emerald-600">
                    {formatCurrencyINR(p.paidAmount)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-amber-600">
                    {formatCurrencyINR(p.dueAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* NEW PURCHASE MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-sm text-neutral-900">Record Inward Stock Purchase</h3>
              <button onClick={() => setShowAddModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddPurchase} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Supplier *</label>
                <select
                  required
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                >
                  <option value="">-- Choose Supplier --</option>
                  {suppliers.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.companyName} ({s.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Vendor Bill No</label>
                  <input
                    type="text"
                    placeholder="INV/2026/8912"
                    value={supplierInvoiceNo}
                    onChange={(e) => setSupplierInvoiceNo(e.target.value)}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Item Description *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 22K Raw Gold Grain / Chains"
                    value={itemName}
                    onChange={(e) => setItemName(e.target.value)}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Net Wt (g) *</label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    value={netWeight}
                    onChange={(e) => {
                      setNetWeight(Number(e.target.value));
                      setGrossWeight(Number(e.target.value));
                    }}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Rate/g *</label>
                  <input
                    type="number"
                    required
                    value={ratePerGram}
                    onChange={(e) => setRatePerGram(Number(e.target.value))}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Paid Now</label>
                  <input
                    type="number"
                    value={paidAmount}
                    onChange={(e) => setPaidAmount(Number(e.target.value))}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold text-emerald-600"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 rounded-xl border border-border font-bold text-neutral-600 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold shadow-gold"
                >
                  Save & Inward Stock
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
