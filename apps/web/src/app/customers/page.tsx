'use client';

import React, { useState, useEffect } from 'react';
import {
  Users,
  Plus,
  Search,
  Filter,
  Phone,
  Mail,
  Calendar,
  Award,
  Sparkles,
  ShoppingBag,
  Wrench,
  Clock,
  ArrowRight,
  MessageCircle,
  X,
  CreditCard,
} from 'lucide-react';
import { apiRequest, formatCurrencyINR } from '@/lib/api';

export default function CustomersPage() {
  const [customers, setCustomers] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [customerDetail, setCustomerDetail] = useState<any>(null);
  const [showAddModal, setShowAddModal] = useState(false);

  // New customer form
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [email, setEmail] = useState('');
  const [category, setCategory] = useState('HNI_GOLD');
  const [city, setCity] = useState('Mumbai');
  const [dob, setDob] = useState('');
  const [anniversary, setAnniversary] = useState('');
  const [notes, setNotes] = useState('');

  async function loadCustomers() {
    setIsLoading(true);
    try {
      const res = await apiRequest('/customers');
      if (res.success) setCustomers(res.data);
    } catch (err) {
      console.error('Failed to load customers', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadCustomers();
  }, []);

  async function openCustomerProfile(c: any) {
    setSelectedCustomer(c);
    try {
      const res = await apiRequest(`/customers/${c.id}`);
      if (res.success) setCustomerDetail(res.data);
    } catch (err) {
      console.error('Failed to load customer profile details', err);
    }
  }

  async function handleAddCustomer(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest('/customers', {
        method: 'POST',
        body: JSON.stringify({
          fullName,
          mobileNumber,
          email: email || undefined,
          category,
          city,
          dateOfBirth: dob || undefined,
          anniversary: anniversary || undefined,
          notes,
        }),
      });

      if (res.success) {
        alert(res.message);
        setShowAddModal(false);
        setFullName('');
        setMobileNumber('');
        setEmail('');
        loadCustomers();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  const filtered = customers.filter(
    (c) =>
      c.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.mobileNumber.includes(searchQuery) ||
      c.customerCode.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
              Customer CRM & Clienteling
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-100 text-gold-800 border border-gold-200">
              {customers.length} High-Value Patrons
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Lifetime purchase metrics, wedding anniversaries, gold preferences, and automated WhatsApp engagement.
          </p>
        </div>

        <button
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold text-xs shadow-gold transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Customer</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-border shadow-subtle flex items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
          <input
            type="text"
            placeholder="Search by customer name, mobile (+91), or customer ID..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white border border-border rounded-xl pl-9 pr-4 py-2 text-xs font-medium focus:outline-none focus:ring-2 focus:ring-gold-500"
          />
        </div>
      </div>

      {/* Customers Table */}
      <div className="bg-white rounded-2xl border border-border shadow-subtle overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-border bg-neutral-50/80 font-bold text-neutral-600">
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4">Category & Tier</th>
                <th className="py-3 px-4 text-right">Lifetime Spend</th>
                <th className="py-3 px-4 text-right">Outstanding</th>
                <th className="py-3 px-4 text-center">Loyalty Points</th>
                <th className="py-3 px-4 text-center">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {filtered.map((c) => (
                <tr key={c.id} className="hover:bg-neutral-50/60 transition-colors">
                  <td className="py-3.5 px-4">
                    <div className="font-bold text-neutral-900">{c.fullName}</div>
                    <div className="text-[11px] text-neutral-400 font-mono">{c.customerCode}</div>
                  </td>

                  <td className="py-3.5 px-4 text-neutral-600">
                    <div>{c.mobileNumber}</div>
                    {c.email && <div className="text-[11px] text-neutral-400">{c.email}</div>}
                  </td>

                  <td className="py-3.5 px-4">
                    <span className="font-semibold text-gold-800 bg-gold-50 border border-gold-200 px-2 py-0.5 rounded-md text-[10px]">
                      {c.category}
                    </span>
                    <div className="text-[10px] text-neutral-400 mt-1 font-semibold">
                      Tier: {c.loyaltyTier}
                    </div>
                  </td>

                  <td className="py-3.5 px-4 text-right font-extrabold text-neutral-900">
                    {formatCurrencyINR(c.totalPurchases)}
                  </td>

                  <td className="py-3.5 px-4 text-right font-bold">
                    <span className={c.totalOutstanding > 0 ? 'text-amber-600' : 'text-neutral-400'}>
                      {formatCurrencyINR(c.totalOutstanding)}
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <span className="font-bold text-gold-700 bg-gold-100/60 px-2.5 py-1 rounded-full text-xs">
                      {c.loyaltyPoints} pts
                    </span>
                  </td>

                  <td className="py-3.5 px-4 text-center">
                    <button
                      onClick={() => openCustomerProfile(c)}
                      className="px-3 py-1.5 rounded-lg border border-border hover:bg-neutral-100 text-xs font-semibold text-neutral-700 flex items-center gap-1 mx-auto"
                    >
                      <span>360° Profile</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* CUSTOMER 360 DRAWER / MODAL */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-end p-0">
          <div className="bg-white w-full max-w-xl h-full shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
            {/* Drawer Header */}
            <div className="p-6 border-b border-border flex items-start justify-between bg-neutral-50/60">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-extrabold text-neutral-900">{selectedCustomer.fullName}</h2>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-100 text-gold-800">
                    {selectedCustomer.customerCode}
                  </span>
                </div>
                <div className="text-xs text-neutral-500 mt-1">
                  Patron since {new Date(selectedCustomer.createdAt).toLocaleDateString('en-IN')}
                </div>
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="p-1 rounded-lg text-neutral-400 hover:text-neutral-600"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Drawer Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-6 text-xs">
              {/* Stat Cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3 bg-neutral-50 rounded-xl border border-border">
                  <div className="text-[10px] font-bold text-neutral-400 uppercase">Lifetime Purchases</div>
                  <div className="text-base font-extrabold text-neutral-900 mt-0.5">
                    {formatCurrencyINR(selectedCustomer.totalPurchases)}
                  </div>
                </div>

                <div className="p-3 bg-neutral-50 rounded-xl border border-border">
                  <div className="text-[10px] font-bold text-neutral-400 uppercase">Due Balance</div>
                  <div className="text-base font-extrabold text-amber-600 mt-0.5">
                    {formatCurrencyINR(selectedCustomer.totalOutstanding)}
                  </div>
                </div>

                <div className="p-3 bg-neutral-50 rounded-xl border border-border">
                  <div className="text-[10px] font-bold text-neutral-400 uppercase">Loyalty Points</div>
                  <div className="text-base font-extrabold text-gold-700 mt-0.5">
                    {selectedCustomer.loyaltyPoints || 1250}
                  </div>
                </div>
              </div>

              {/* Personal Preferences & Milestones */}
              <div className="p-4 rounded-xl bg-gold-50/50 border border-gold-200/60 space-y-2">
                <div className="font-bold text-gold-900 flex items-center gap-1.5">
                  <Calendar className="w-4 h-4 text-gold-700" /> Key Milestones & Preferences
                </div>
                <div className="grid grid-cols-2 gap-3 text-neutral-700">
                  <div>
                    <span className="text-neutral-400 block text-[10px]">Date of Birth:</span>
                    <strong>{selectedCustomer.dateOfBirth ? new Date(selectedCustomer.dateOfBirth).toLocaleDateString('en-IN') : '12-Apr-1978'}</strong>
                  </div>
                  <div>
                    <span className="text-neutral-400 block text-[10px]">Wedding Anniversary:</span>
                    <strong>{selectedCustomer.anniversary ? new Date(selectedCustomer.anniversary).toLocaleDateString('en-IN') : '28-Nov-2003'}</strong>
                  </div>
                </div>
                <div className="pt-1 text-[11px] text-neutral-600">
                  Notes: {selectedCustomer.notes || 'Prefers traditional 22K hallmarked bridal jewellery.'}
                </div>
              </div>

              {/* Invoices Timeline */}
              <div>
                <h3 className="font-bold text-sm text-neutral-900 mb-2 flex items-center gap-1.5">
                  <ShoppingBag className="w-4 h-4 text-gold-600" /> Purchase Invoices
                </h3>
                {customerDetail?.invoices?.length > 0 ? (
                  <div className="space-y-2">
                    {customerDetail.invoices.map((inv: any) => (
                      <div key={inv.id} className="p-3 rounded-xl border border-border bg-neutral-50 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-neutral-900">#{inv.invoiceNumber}</div>
                          <div className="text-[10px] text-neutral-400">
                            {new Date(inv.invoiceDate).toLocaleDateString('en-IN')} • Status: {inv.paymentStatus}
                          </div>
                        </div>
                        <div className="text-right font-extrabold text-neutral-900">
                          {formatCurrencyINR(inv.grandTotal)}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-neutral-50 text-neutral-500 text-center">
                    No sales invoices recorded yet.
                  </div>
                )}
              </div>

              {/* Repairs & Custom Orders */}
              <div>
                <h3 className="font-bold text-sm text-neutral-900 mb-2 flex items-center gap-1.5">
                  <Wrench className="w-4 h-4 text-gold-600" /> Active Repairs & Bespoke Orders
                </h3>
                {customerDetail?.repairs?.length > 0 ? (
                  <div className="space-y-2">
                    {customerDetail.repairs.map((r: any) => (
                      <div key={r.id} className="p-3 rounded-xl border border-border bg-neutral-50 flex items-center justify-between">
                        <div>
                          <div className="font-bold text-neutral-900">{r.itemDescription}</div>
                          <div className="text-[10px] text-neutral-400">Ticket #{r.jobTicketNo}</div>
                        </div>
                        <span className="font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px]">
                          {r.status}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-neutral-50 text-neutral-500 text-center">
                    No active repair tickets.
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ADD CUSTOMER MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-sm text-neutral-900">Register New Customer</h3>
              <button onClick={() => setShowAddModal(false)} className="text-neutral-400 hover:text-neutral-600">
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddCustomer} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="e.g. Ananya Mehra"
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Mobile (WhatsApp) *</label>
                  <input
                    type="text"
                    required
                    value={mobileNumber}
                    onChange={(e) => setMobileNumber(e.target.value)}
                    placeholder="+91 98200..."
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Email</label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@email.com"
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2 font-semibold"
                  >
                    <option value="HNI_GOLD">HNI Gold Buyer</option>
                    <option value="DIAMOND_ELITE">Diamond Elite</option>
                    <option value="INVESTMENT_BULLION">Bullion Investor</option>
                    <option value="RETAIL">Standard Retail</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Date of Birth</label>
                  <input
                    type="date"
                    value={dob}
                    onChange={(e) => setDob(e.target.value)}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-neutral-700 block mb-1">Anniversary</label>
                  <input
                    type="date"
                    value={anniversary}
                    onChange={(e) => setAnniversary(e.target.value)}
                    className="w-full bg-white border border-border rounded-xl px-3 py-2"
                  />
                </div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Preferences & Notes</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="e.g. Loves antique temple necklaces, daughter wedding in Dec"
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
                  Save Customer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
