'use client';

import React, { useState, useEffect } from 'react';
import {
  Boxes,
  Plus,
  ArrowRightLeft,
  Search,
  Filter,
  CheckCircle2,
  AlertTriangle,
  History,
  Scale,
  Sparkles,
  Barcode,
  X,
} from 'lucide-react';
import { apiRequest, formatCurrencyINR, formatWeightGrams } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function InventoryPage() {
  const { activeBranch } = useAuth();
  const [inventoryList, setInventoryList] = useState<any[]>([]);
  const [movements, setMovements] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [activeTab, setActiveTab] = useState<'stock' | 'movements'>('stock');
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');

  // Modals
  const [showStockInModal, setShowStockInModal] = useState(false);
  const [showTransferModal, setShowTransferModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<any>(null);

  // Form states
  const [stockInQty, setStockInQty] = useState(1);
  const [transferQty, setTransferQty] = useState(1);
  const [transferTargetBranch, setTransferTargetBranch] = useState('branch-zaveri-002');

  async function loadInventory() {
    setIsLoading(true);
    try {
      const [invRes, movRes, catRes] = await Promise.all([
        apiRequest('/inventory'),
        apiRequest('/inventory/movements'),
        apiRequest('/products/categories'),
      ]);

      if (invRes.success) setInventoryList(invRes.data);
      if (movRes.success) setMovements(movRes.data);
      if (catRes.success) setCategories(catRes.data);
    } catch (err) {
      console.error('Failed to load inventory', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadInventory();
  }, []);

  async function handleStockIn(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct) return;

    try {
      const res = await apiRequest('/inventory/stock-in', {
        method: 'POST',
        body: JSON.stringify({
          productId: selectedProduct.id,
          branchId: activeBranch?.id || 'branch-bandra-001',
          quantity: Number(stockInQty),
          reason: 'Showroom Stock Replenishment',
        }),
      });

      if (res.success) {
        alert(res.message);
        setShowStockInModal(false);
        loadInventory();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleTransfer(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedProduct) return;

    try {
      const res = await apiRequest('/inventory/stock-transfer', {
        method: 'POST',
        body: JSON.stringify({
          productId: selectedProduct.id,
          fromBranchId: activeBranch?.id || 'branch-bandra-001',
          toBranchId: transferTargetBranch,
          quantity: Number(transferQty),
          reason: 'Inter-branch stock balancing',
        }),
      });

      if (res.success) {
        alert(res.message);
        setShowTransferModal(false);
        loadInventory();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  const filteredItems = inventoryList.filter((item) => {
    const prod = item.product;
    if (!prod) return false;
    const matchesSearch =
      prod.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      prod.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (prod.huid && prod.huid.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCat = !selectedCategory || prod.categoryId === selectedCategory;
    return matchesSearch && matchesCat;
  });

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
              Jewellery Inventory & Vault
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-100 text-gold-800 border border-gold-200">
              {activeBranch?.name}
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Real-time hallmarked gold, certified diamonds, pure silver vault reserves with HUID tracking.
          </p>
        </div>

        {/* View Switcher Tabs */}
        <div className="flex items-center gap-2">
          <div className="flex bg-neutral-100 p-1 rounded-xl text-xs font-semibold text-neutral-600">
            <button
              onClick={() => setActiveTab('stock')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'stock' ? 'bg-white text-neutral-900 shadow-sm font-bold' : 'hover:text-neutral-900'
              }`}
            >
              Vault Stock Items
            </button>
            <button
              onClick={() => setActiveTab('movements')}
              className={`px-3 py-1.5 rounded-lg transition-all ${
                activeTab === 'movements' ? 'bg-white text-neutral-900 shadow-sm font-bold' : 'hover:text-neutral-900'
              }`}
            >
              Stock Audit Ledger
            </button>
          </div>
        </div>
      </div>

      {activeTab === 'stock' ? (
        <div className="bg-white rounded-2xl border border-border shadow-subtle overflow-hidden">
          {/* Filters Bar */}
          <div className="p-4 border-b border-border bg-neutral-50/50 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="relative w-full sm:w-80">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search by Name, SKU or HUID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-white border border-border rounded-xl pl-9 pr-4 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-gold-500"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="text-xs bg-white border border-border rounded-xl px-3 py-2 font-medium text-neutral-800 focus:outline-none focus:ring-1 focus:ring-gold-500"
              >
                <option value="">All Categories</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Table */}
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-neutral-50/80 font-bold text-neutral-600">
                  <th className="py-3 px-4">Jewellery Item</th>
                  <th className="py-3 px-4">Metal & Karat</th>
                  <th className="py-3 px-4">Gross / Net Weight</th>
                  <th className="py-3 px-4">HUID / Hallmark</th>
                  <th className="py-3 px-4 text-center">In-Stock Qty</th>
                  <th className="py-3 px-4 text-right">Est. Valuation</th>
                  <th className="py-3 px-4 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredItems.map((inv) => {
                  const p = inv.product;
                  if (!p) return null;

                  return (
                    <tr key={inv.id} className="hover:bg-neutral-50/60 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-bold text-neutral-900">{p.name}</div>
                        <div className="text-[11px] text-neutral-400 font-mono">
                          {p.sku} • Location: <span className="text-neutral-600 font-medium">{inv.locationBin}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-semibold text-gold-800 bg-gold-50 border border-gold-200/60 px-2 py-0.5 rounded-md text-[10px]">
                          {p.metalType} ({p.purityKarat}K)
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="text-neutral-800 font-medium">Gross: {p.grossWeight}g</div>
                        <div className="text-neutral-500 text-[11px]">Net: {p.netWeight}g</div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="font-mono text-xs font-semibold text-neutral-800 bg-neutral-100 px-2 py-0.5 rounded">
                          {p.huid || 'BIS-916'}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-center">
                        <span
                          className={`font-bold px-2.5 py-1 rounded-full text-xs ${
                            inv.isLowStock
                              ? 'bg-amber-100 text-amber-800 border border-amber-200'
                              : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                          }`}
                        >
                          {inv.quantity} units
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right font-extrabold text-neutral-900">
                        {formatCurrencyINR(inv.stockValue)}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => {
                              setSelectedProduct(p);
                              setShowStockInModal(true);
                            }}
                            className="p-1.5 rounded-lg border border-border hover:bg-gold-50 text-neutral-700 hover:text-gold-700 transition-colors"
                            title="Inward Stock In"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedProduct(p);
                              setShowTransferModal(true);
                            }}
                            className="p-1.5 rounded-lg border border-border hover:bg-neutral-100 text-neutral-700 transition-colors"
                            title="Inter-branch Transfer"
                          >
                            <ArrowRightLeft className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Stock Movements Audit Ledger Table */
        <div className="bg-white rounded-2xl border border-border shadow-subtle overflow-hidden">
          <div className="p-4 border-b border-border bg-neutral-50/50 flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-800">Immutable Stock Movement Audit Ledger</span>
            <span className="text-[11px] text-neutral-500">Every inward, sale, transfer and adjustment is logged</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-neutral-50/80 font-bold text-neutral-600">
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Jewellery Item</th>
                  <th className="py-3 px-4">Action Type</th>
                  <th className="py-3 px-4 text-center">Qty Change</th>
                  <th className="py-3 px-4 text-right">Net Wt</th>
                  <th className="py-3 px-4">Reference / Reason</th>
                  <th className="py-3 px-4">Staff Member</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {movements.map((m) => (
                  <tr key={m.id} className="hover:bg-neutral-50/60 transition-colors">
                    <td className="py-3 px-4 text-neutral-500 font-mono text-[11px]">
                      {new Date(m.createdAt).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-neutral-900">{m.productName}</div>
                      <div className="text-[11px] text-neutral-400 font-mono">{m.sku}</div>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                          m.movementType === 'SALE'
                            ? 'bg-blue-100 text-blue-800'
                            : m.movementType === 'STOCK_IN'
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {m.movementType}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center font-bold">
                      <span className={m.quantity > 0 ? 'text-emerald-600' : 'text-blue-600'}>
                        {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-medium text-neutral-800">
                      {formatWeightGrams(m.netWeight)}
                    </td>
                    <td className="py-3 px-4 text-neutral-600">
                      <div>{m.reason}</div>
                      <div className="text-[10px] text-neutral-400 font-mono">Ref: {m.referenceNo}</div>
                    </td>
                    <td className="py-3 px-4 text-neutral-700 font-medium">
                      {m.performedBy}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: Stock In */}
      {showStockInModal && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-sm text-neutral-900">Inward Vault Stock</h3>
              <button onClick={() => setShowStockInModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleStockIn} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Jewellery Item</label>
                <div className="p-2.5 rounded-xl bg-neutral-100 font-bold text-neutral-800">
                  {selectedProduct.name} ({selectedProduct.sku})
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Target Branch</label>
                <div className="p-2.5 rounded-xl bg-neutral-100 font-medium text-neutral-800">
                  {activeBranch?.name}
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Quantity to Inward</label>
                <input
                  type="number"
                  min="1"
                  value={stockInQty}
                  onChange={(e) => setStockInQty(Number(e.target.value))}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold text-neutral-900 focus:outline-none focus:ring-2 focus:ring-gold-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowStockInModal(false)}
                  className="px-4 py-2 rounded-xl border border-border font-bold text-neutral-600 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold shadow-gold"
                >
                  Confirm Inward
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Stock Transfer */}
      {showTransferModal && selectedProduct && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-sm text-neutral-900">Inter-Showroom Stock Transfer</h3>
              <button onClick={() => setShowTransferModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleTransfer} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Jewellery Item</label>
                <div className="p-2.5 rounded-xl bg-neutral-100 font-bold text-neutral-800">
                  {selectedProduct.name} ({selectedProduct.sku})
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Destination Branch</label>
                <select
                  value={transferTargetBranch}
                  onChange={(e) => setTransferTargetBranch(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-semibold text-neutral-800"
                >
                  <option value="branch-zaveri-002">Zaveri Bazaar Retail & Wholesale</option>
                  <option value="branch-bandra-001">Bandra Flagship Showroom</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Quantity</label>
                <input
                  type="number"
                  min="1"
                  value={transferQty}
                  onChange={(e) => setTransferQty(Number(e.target.value))}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold text-neutral-900"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowTransferModal(false)}
                  className="px-4 py-2 rounded-xl border border-border font-bold text-neutral-600 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-bold"
                >
                  Authorize Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
