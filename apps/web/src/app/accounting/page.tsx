'use client';

import React, { useState, useEffect } from 'react';
import {
  Receipt,
  Plus,
  DollarSign,
  TrendingUp,
  CreditCard,
  Building2,
  Calendar,
  X,
  FileText,
} from 'lucide-react';
import { apiRequest, formatCurrencyINR } from '@/lib/api';

export default function AccountingPage() {
  const [summary, setSummary] = useState<any>(null);
  const [expenses, setExpenses] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showExpenseModal, setShowExpenseModal] = useState(false);

  // Form states
  const [category, setCategory] = useState('Store Utilities');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState<number>(5000);
  const [paymentMethod, setPaymentMethod] = useState('UPI');
  const [paidTo, setPaidTo] = useState('');
  const [description, setDescription] = useState('');

  async function loadAccounting() {
    setIsLoading(true);
    try {
      const [sumRes, expRes] = await Promise.all([
        apiRequest('/accounting/summary'),
        apiRequest('/accounting/expenses'),
      ]);
      if (sumRes.success) setSummary(sumRes.data);
      if (expRes.success) setExpenses(expRes.data);
    } catch (err) {
      console.error('Failed to load accounting data', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadAccounting();
  }, []);

  async function handleAddExpense(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest('/accounting/expenses', {
        method: 'POST',
        body: JSON.stringify({
          category,
          title,
          amount: Number(amount),
          paymentMethod,
          paidTo,
          description,
        }),
      });

      if (res.success) {
        alert(res.message);
        setShowExpenseModal(false);
        setTitle('');
        setPaidTo('');
        loadAccounting();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  if (isLoading || !summary) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-gold-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
              Accounting, Cash Book & P&L
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-100 text-gold-800 border border-gold-200">
              Indian GST Compliant
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Real-time daily showroom collections, operating expenses, cash in hand, bank balance, and GST liability.
          </p>
        </div>

        <button
          onClick={() => setShowExpenseModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold text-xs shadow-gold transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Record Store Expense</span>
        </button>
      </div>

      {/* Financial Overview Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-5 rounded-2xl border border-border bg-white shadow-subtle">
          <div className="text-xs font-bold text-neutral-400 uppercase">Gross Sales Revenue</div>
          <div className="text-2xl font-extrabold text-neutral-900 mt-1">
            {formatCurrencyINR(summary.totalSalesRevenue)}
          </div>
          <div className="text-[11px] text-neutral-500 mt-2">
            Collections: <strong className="text-emerald-600">{formatCurrencyINR(summary.totalCollections)}</strong>
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border bg-white shadow-subtle">
          <div className="text-xs font-bold text-neutral-400 uppercase">Operating Expenses</div>
          <div className="text-2xl font-extrabold text-red-600 mt-1">
            {formatCurrencyINR(summary.totalExpenses)}
          </div>
          <div className="text-[11px] text-neutral-500 mt-2">Rent, Hallmarking & Salaries</div>
        </div>

        <div className="p-5 rounded-2xl border border-border bg-white shadow-subtle">
          <div className="text-xs font-bold text-neutral-400 uppercase">Estimated Net Profit</div>
          <div className="text-2xl font-extrabold text-emerald-600 mt-1">
            {formatCurrencyINR(summary.pnl.netProfit)}
          </div>
          <div className="text-[11px] text-neutral-500 mt-2">
            Gross Margin: {formatCurrencyINR(summary.pnl.estimatedGrossProfit)}
          </div>
        </div>

        <div className="p-5 rounded-2xl border border-border bg-white shadow-subtle">
          <div className="text-xs font-bold text-neutral-400 uppercase">GST Output Liability</div>
          <div className="text-2xl font-extrabold text-blue-600 mt-1">
            {formatCurrencyINR(summary.taxSummary.totalGstLiability)}
          </div>
          <div className="text-[11px] text-neutral-500 mt-2">
            CGST: {formatCurrencyINR(summary.taxSummary.cgst)} • SGST: {formatCurrencyINR(summary.taxSummary.sgst)}
          </div>
        </div>
      </div>

      {/* Cash Book & Bank Balance */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-5 rounded-2xl border border-border bg-gradient-to-br from-emerald-50/70 to-white">
          <div className="text-xs font-bold text-emerald-900 uppercase">Showroom Cash-in-Hand Register</div>
          <div className="text-2xl font-extrabold text-neutral-900 mt-1">
            {formatCurrencyINR(summary.cashBook.cashInHand)}
          </div>
          <div className="text-xs text-neutral-500 mt-1">Daily physical currency vault balance</div>
        </div>

        <div className="p-5 rounded-2xl border border-border bg-gradient-to-br from-blue-50/70 to-white">
          <div className="text-xs font-bold text-blue-900 uppercase">Bank Account (HDFC Current A/c)</div>
          <div className="text-2xl font-extrabold text-neutral-900 mt-1">
            {formatCurrencyINR(summary.cashBook.bankBalance)}
          </div>
          <div className="text-xs text-neutral-500 mt-1">UPI & Credit Card POS settlements</div>
        </div>
      </div>

      {/* Operating Expenses Table */}
      <div className="bg-white rounded-2xl border border-border shadow-subtle overflow-hidden">
        <div className="p-4 border-b border-border bg-neutral-50/50 flex items-center justify-between">
          <span className="text-xs font-bold text-neutral-800">Store Operating Expenses Log</span>
          <span className="text-[11px] text-neutral-500">{expenses.length} Entries Logged</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-neutral-50/80 font-bold text-neutral-600">
                <th className="py-3 px-4">Date</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Expense Title</th>
                <th className="py-3 px-4">Paid To</th>
                <th className="py-3 px-4">Mode</th>
                <th className="py-3 px-4 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {expenses.map((exp) => (
                <tr key={exp.id} className="hover:bg-neutral-50/60 transition-colors">
                  <td className="py-3.5 px-4 text-neutral-500 font-mono text-[11px]">
                    {new Date(exp.expenseDate).toLocaleDateString('en-IN')}
                  </td>
                  <td className="py-3.5 px-4">
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700">
                      {exp.category}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 font-bold text-neutral-900">{exp.title}</td>
                  <td className="py-3.5 px-4 text-neutral-600">{exp.paidTo}</td>
                  <td className="py-3.5 px-4 font-mono text-neutral-500 text-[11px]">
                    {exp.paymentMethod}
                  </td>
                  <td className="py-3.5 px-4 text-right font-extrabold text-neutral-900">
                    {formatCurrencyINR(exp.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECORD EXPENSE MODAL */}
      {showExpenseModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-sm text-neutral-900">Record Store Expense</h3>
              <button onClick={() => setShowExpenseModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddExpense} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Expense Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-semibold"
                >
                  <option value="Hallmarking & BIS Testing">Hallmarking & BIS Testing</option>
                  <option value="Store Utilities">Store Utilities & Electricity</option>
                  <option value="Jewellery Packaging">Packaging & Luxury Velvet Boxes</option>
                  <option value="Staff Refreshments">Staff Refreshments & Food</option>
                  <option value="Karigar Labour">Direct Karigar Job Labour</option>
                  <option value="Security & Vault">Armed Guard & Safe Maintenance</option>
                </select>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Title / Description *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. BIS laser hallmark fee for 25 necklace sets"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Amount (INR) *</label>
                  <input
                    type="number"
                    required
                    value={amount}
                    onChange={(e) => setAmount(Number(e.target.value))}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold"
                  />
                </div>

                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Payment Method</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-semibold"
                  >
                    <option value="CASH">Cash</option>
                    <option value="UPI">UPI</option>
                    <option value="BANK_TRANSFER">Bank Transfer</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Paid To (Vendor/Payee)</label>
                <input
                  type="text"
                  placeholder="e.g. BIS Hallmarking Assay Lab"
                  value={paidTo}
                  onChange={(e) => setPaidTo(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowExpenseModal(false)}
                  className="px-4 py-2 rounded-xl border border-border font-bold text-neutral-600 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold shadow-gold"
                >
                  Log Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
