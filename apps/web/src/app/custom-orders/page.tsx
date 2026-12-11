'use client';

import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  Plus,
  Clock,
  Calendar,
  CheckCircle2,
  Image as ImageIcon,
  DollarSign,
  X,
} from 'lucide-react';
import { apiRequest, formatCurrencyINR } from '@/lib/api';

export default function CustomOrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);

  // Form states
  const [customerId, setCustomerId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [metalType, setMetalType] = useState('GOLD_18K');
  const [estimatedWeight, setEstimatedWeight] = useState<number>(30);
  const [estimatedPrice, setEstimatedPrice] = useState<number>(250000);
  const [advancePaid, setAdvancePaid] = useState<number>(50000);

  async function loadCustomOrders() {
    setIsLoading(true);
    try {
      const [ordRes, custRes] = await Promise.all([
        apiRequest('/custom-orders'),
        apiRequest('/customers'),
      ]);
      if (ordRes.success) setOrders(ordRes.data);
      if (custRes.success) setCustomers(custRes.data);
    } catch (err) {
      console.error('Failed to load custom orders', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadCustomOrders();
  }, []);

  async function handleAddOrder(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest('/custom-orders', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          title,
          description,
          metalType,
          estimatedWeight: Number(estimatedWeight),
          estimatedPrice: Number(estimatedPrice),
          advancePaid: Number(advancePaid),
        }),
      });

      if (res.success) {
        alert(res.message);
        setShowAddModal(false);
        loadCustomOrders();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleUpdateStatus(id: string, newStatus: string) {
    try {
      const res = await apiRequest(`/custom-orders/${id}`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });
      if (res.success) loadCustomOrders();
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
              Bespoke Custom Jewellery Orders
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-100 text-gold-800 border border-gold-200">
              High-End Bridal Atelier
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            CAD approvals, gemstone specifications, production tracking, advance payments, and customer milestone updates.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold text-xs shadow-gold transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Custom Order</span>
        </button>
      </div>

      {/* Orders Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {orders.map((o) => (
          <div
            key={o.id}
            className="p-5 rounded-2xl border border-border bg-white shadow-subtle flex flex-col justify-between hover:border-gold-300 transition-all space-y-4"
          >
            <div>
              {/* Photo preview */}
              <div className="h-44 w-full rounded-xl overflow-hidden bg-neutral-100 relative mb-3">
                <img
                  src={o.referenceImage || 'https://images.unsplash.com/photo-1599643478518-a784e5dc4c8f?w=400&q=80'}
                  alt={o.title}
                  className="w-full h-full object-cover"
                />
                <span className="absolute top-2 left-2 font-mono text-[10px] font-bold bg-black/70 text-white px-2 py-0.5 rounded backdrop-blur-sm">
                  #{o.orderNumber}
                </span>
                <span className="absolute top-2 right-2 text-[10px] font-bold bg-gold-600 text-white px-2 py-0.5 rounded shadow-sm">
                  {o.status}
                </span>
              </div>

              <h2 className="font-bold text-sm text-neutral-900 leading-snug">{o.title}</h2>
              <p className="text-xs text-neutral-500 mt-1 line-clamp-2">{o.description}</p>

              {/* Order Specs */}
              <div className="grid grid-cols-2 gap-2 mt-3 p-3 rounded-xl bg-neutral-50 text-[11px]">
                <div>
                  <span className="text-neutral-400 block text-[10px]">Client</span>
                  <strong className="text-neutral-900">{o.customerName}</strong>
                </div>
                <div>
                  <span className="text-neutral-400 block text-[10px]">Est. Weight</span>
                  <strong className="text-neutral-900">{o.estimatedWeight}g ({o.metalType})</strong>
                </div>
                <div>
                  <span className="text-neutral-400 block text-[10px]">Quoted Value</span>
                  <strong className="text-neutral-900">{formatCurrencyINR(o.estimatedPrice)}</strong>
                </div>
                <div>
                  <span className="text-neutral-400 block text-[10px]">Advance Paid</span>
                  <strong className="text-emerald-700 font-bold">{formatCurrencyINR(o.advancePaid)}</strong>
                </div>
              </div>
            </div>

            {/* Status Pipeline Step */}
            <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
              <span className="text-neutral-400 font-medium">Due: {new Date(o.dueDate).toLocaleDateString('en-IN')}</span>

              <select
                value={o.status}
                onChange={(e) => handleUpdateStatus(o.id, e.target.value)}
                className="text-[11px] font-bold bg-white border border-neutral-300 rounded-lg px-2 py-1 text-neutral-800 focus:outline-none focus:ring-1 focus:ring-gold-500"
              >
                <option value="ENQUIRY">Enquiry</option>
                <option value="QUOTATION">Quotation</option>
                <option value="CONFIRMED">Confirmed</option>
                <option value="DESIGN_APPROVED">CAD Approved</option>
                <option value="PRODUCTION">Production</option>
                <option value="QUALITY_CHECK">Quality Check</option>
                <option value="READY">Ready</option>
                <option value="DELIVERED">Delivered</option>
              </select>
            </div>
          </div>
        ))}
      </div>

      {/* NEW CUSTOM ORDER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-sm text-neutral-900">Create Bespoke Order Request</h3>
              <button onClick={() => setShowAddModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddOrder} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Customer *</label>
                <select
                  required
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                >
                  <option value="">-- Choose Client --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.mobileNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Order Title *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 18K Solitaire Necklace with Emerald Drop"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Metal</label>
                  <select
                    value={metalType}
                    onChange={(e) => setMetalType(e.target.value)}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-semibold"
                  >
                    <option value="GOLD_22K">22K Gold</option>
                    <option value="GOLD_18K">18K Gold</option>
                    <option value="PLATINUM">Platinum</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Est. Weight (g) *</label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    value={estimatedWeight}
                    onChange={(e) => setEstimatedWeight(Number(e.target.value))}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Quoted Price (INR)</label>
                  <input
                    type="number"
                    required
                    value={estimatedPrice}
                    onChange={(e) => setEstimatedPrice(Number(e.target.value))}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold"
                  />
                </div>

                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Advance Received (INR)</label>
                  <input
                    type="number"
                    value={advancePaid}
                    onChange={(e) => setAdvancePaid(Number(e.target.value))}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold text-emerald-600"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Detailed Specifications</label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="CAD drawing to be prepared, Zambian emeralds, round brilliant diamonds"
                  className="w-full bg-white border border-border rounded-xl px-3 py-2"
                />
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
                  Initiate Order
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
