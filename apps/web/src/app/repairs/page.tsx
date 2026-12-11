'use client';

import React, { useState, useEffect } from 'react';
import {
  Wrench,
  Plus,
  Clock,
  CheckCircle2,
  AlertCircle,
  Filter,
  User,
  Scale,
  Sparkles,
  Printer,
  X,
} from 'lucide-react';
import { apiRequest, formatCurrencyINR, formatWeightGrams } from '@/lib/api';

export default function RepairsPage() {
  const [repairs, setRepairs] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [filterStatus, setFilterStatus] = useState('');

  // Form state
  const [customerId, setCustomerId] = useState('');
  const [itemDescription, setItemDescription] = useState('');
  const [metalType, setMetalType] = useState('GOLD_22K');
  const [weightReceived, setWeightReceived] = useState<number>(5.0);
  const [problemSummary, setProblemSummary] = useState('');
  const [estimatedCharge, setEstimatedCharge] = useState<number>(1500);
  const [advancePaid, setAdvancePaid] = useState<number>(500);
  const [promisedDate, setPromisedDate] = useState('');

  async function loadRepairs() {
    setIsLoading(true);
    try {
      const [repRes, custRes] = await Promise.all([
        apiRequest('/repairs'),
        apiRequest('/customers'),
      ]);
      if (repRes.success) setRepairs(repRes.data);
      if (custRes.success) setCustomers(custRes.data);
    } catch (err) {
      console.error('Failed to load repairs', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadRepairs();
  }, []);

  async function handleAddRepair(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest('/repairs', {
        method: 'POST',
        body: JSON.stringify({
          customerId,
          itemDescription,
          metalType,
          weightReceived: Number(weightReceived),
          problemSummary,
          estimatedCharge: Number(estimatedCharge),
          advancePaid: Number(advancePaid),
          promisedDate: promisedDate || undefined,
        }),
      });

      if (res.success) {
        alert(res.message);
        setShowAddModal(false);
        loadRepairs();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  async function handleUpdateStatus(id: string, newStatus: string) {
    try {
      const res = await apiRequest(`/repairs/${id}/status`, {
        method: 'PUT',
        body: JSON.stringify({ status: newStatus }),
      });

      if (res.success) {
        loadRepairs();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  const statuses = [
    'ALL',
    'RECEIVED',
    'INSPECTION',
    'IN_PROGRESS',
    'QUALITY_CHECK',
    'READY_FOR_DELIVERY',
    'DELIVERED',
  ];

  const filtered = filterStatus && filterStatus !== 'ALL'
    ? repairs.filter((r) => r.status === filterStatus)
    : repairs;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
              Jewellery Repair & Karigar Job Work
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-100 text-gold-800 border border-gold-200">
              Active Workshop Pipeline
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Receipt weight tracking, before/after photo verification, craftsman labor assignment, and delivery settlements.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold text-xs shadow-gold transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New Repair Ticket</span>
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex bg-white p-2 rounded-2xl border border-border shadow-subtle overflow-x-auto gap-1 text-xs">
        {statuses.map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s === 'ALL' ? '' : s)}
            className={`px-3 py-1.5 rounded-xl font-bold whitespace-nowrap transition-all ${
              (filterStatus === '' && s === 'ALL') || filterStatus === s
                ? 'bg-neutral-900 text-white shadow-sm'
                : 'text-neutral-600 hover:bg-neutral-100'
            }`}
          >
            {s.replace(/_/g, ' ')}
          </button>
        ))}
      </div>

      {/* Repair Tickets Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filtered.map((r) => (
          <div
            key={r.id}
            className="p-5 rounded-2xl border border-border bg-white shadow-subtle flex flex-col justify-between hover:border-gold-300 transition-all space-y-4"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold text-neutral-900 bg-neutral-100 px-2.5 py-1 rounded-lg">
                  #{r.jobTicketNo}
                </span>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                    r.status === 'READY_FOR_DELIVERY'
                      ? 'bg-emerald-100 text-emerald-800'
                      : r.status === 'IN_PROGRESS'
                      ? 'bg-blue-100 text-blue-800'
                      : r.status === 'DELIVERED'
                      ? 'bg-neutral-100 text-neutral-600'
                      : 'bg-amber-100 text-amber-800'
                  }`}
                >
                  {r.status.replace(/_/g, ' ')}
                </span>
              </div>

              <div className="font-bold text-sm text-neutral-900 mt-3">{r.itemDescription}</div>
              <p className="text-xs text-neutral-500 mt-1 line-clamp-2">{r.problemSummary}</p>

              {/* Specs */}
              <div className="grid grid-cols-2 gap-2 mt-3 p-2.5 rounded-xl bg-neutral-50 text-[11px]">
                <div>
                  <span className="text-neutral-400 block text-[10px]">Patron</span>
                  <strong className="text-neutral-800">{r.customerName}</strong>
                </div>
                <div>
                  <span className="text-neutral-400 block text-[10px]">Received Weight</span>
                  <strong className="text-neutral-800">{r.weightReceived}g ({r.metalType})</strong>
                </div>
                <div>
                  <span className="text-neutral-400 block text-[10px]">Assigned Craftsman</span>
                  <strong className="text-neutral-800">{r.craftsmanName}</strong>
                </div>
                <div>
                  <span className="text-neutral-400 block text-[10px]">Est. Charges</span>
                  <strong className="text-neutral-800">{formatCurrencyINR(r.finalTotal)}</strong>
                </div>
              </div>
            </div>

            {/* Status Transition Control */}
            <div className="pt-3 border-t border-border flex items-center justify-between text-xs">
              <span className="text-neutral-400 font-medium">Due: {new Date(r.promisedDate).toLocaleDateString('en-IN')}</span>

              <select
                value={r.status}
                onChange={(e) => handleUpdateStatus(r.id, e.target.value)}
                className="text-[11px] font-bold bg-white border border-neutral-300 rounded-lg px-2 py-1 text-neutral-800 focus:outline-none focus:ring-1 focus:ring-gold-500"
              >
                <option value="RECEIVED">Received</option>
                <option value="INSPECTION">Inspection</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="QUALITY_CHECK">Quality Check</option>
                <option value="READY_FOR_DELIVERY">Ready for Pickup</option>
                <option value="DELIVERED">Delivered & Settled</option>
              </select>
            </div>
          </div>
        ))}
      </div>

      {/* NEW REPAIR TICKET MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-sm text-neutral-900">Issue Repair Job Ticket</h3>
              <button onClick={() => setShowAddModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddRepair} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Customer *</label>
                <select
                  required
                  value={customerId}
                  onChange={(e) => setCustomerId(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                >
                  <option value="">-- Select Customer --</option>
                  {customers.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.fullName} ({c.mobileNumber})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Jewellery Item Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 22K Antique Kada - Screw thread repair & polishing"
                  value={itemDescription}
                  onChange={(e) => setItemDescription(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Metal Type</label>
                  <select
                    value={metalType}
                    onChange={(e) => setMetalType(e.target.value)}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-semibold"
                  >
                    <option value="GOLD_22K">22K Gold</option>
                    <option value="GOLD_18K">18K Gold</option>
                    <option value="SILVER">Silver</option>
                    <option value="PLATINUM">Platinum</option>
                  </select>
                </div>

                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Receipt Gross Weight (g) *</label>
                  <input
                    type="number"
                    step="0.001"
                    required
                    value={weightReceived}
                    onChange={(e) => setWeightReceived(Number(e.target.value))}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Defect Summary / Customer Instructions *</label>
                <textarea
                  required
                  rows={2}
                  value={problemSummary}
                  onChange={(e) => setProblemSummary(e.target.value)}
                  placeholder="Prong loose, rhodium polish needed, delivery before wedding"
                  className="w-full bg-white border border-border rounded-xl px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Estimated Charges (INR)</label>
                  <input
                    type="number"
                    value={estimatedCharge}
                    onChange={(e) => setEstimatedCharge(Number(e.target.value))}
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
                  Issue Receipt Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
