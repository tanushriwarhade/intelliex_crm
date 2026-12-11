'use client';

import React, { useState, useEffect } from 'react';
import { GitFork, Plus, Store, MapPin, Phone, Mail, X } from 'lucide-react';
import { apiRequest } from '@/lib/api';

export default function BranchesPage() {
  const [branches, setBranches] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [phone, setPhone] = useState('');
  const [invoicePrefix, setInvoicePrefix] = useState('INV');

  async function loadBranches() {
    try {
      const res = await apiRequest('/branches');
      if (res.success) setBranches(res.data);
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    loadBranches();
  }, []);

  async function handleAddBranch(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest('/branches', {
        method: 'POST',
        body: JSON.stringify({ name, code, address, city, phone, invoicePrefix }),
      });
      if (res.success) {
        alert(res.message);
        setShowModal(false);
        setName('');
        setCode('');
        setAddress('');
        loadBranches();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">Multi-Branch Showroom Management</h1>
          <p className="text-xs text-neutral-500 mt-1">Configure multi-store chains, branch invoice prefixes, and warehouse vaults.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold text-xs shadow-gold"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Branch</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {branches.map((b) => (
          <div key={b.id} className="p-5 rounded-2xl border border-border bg-white shadow-subtle space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sm text-neutral-900 flex items-center gap-2">
                <Store className="w-4 h-4 text-gold-600" /> {b.name}
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-neutral-100 text-neutral-700 font-mono">
                {b.code}
              </span>
            </div>
            <div className="text-xs text-neutral-500 flex items-start gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-neutral-400 mt-0.5 flex-shrink-0" />
              <span>{b.address}, {b.city}</span>
            </div>
            <div className="pt-2 border-t border-border flex justify-between text-xs text-neutral-600 font-medium">
              <span>Invoice Prefix: <strong className="text-neutral-900">{b.invoicePrefix}</strong></span>
              <span className="text-emerald-600 font-bold">Active Store</span>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-sm text-neutral-900">Add New Showroom Branch</h3>
              <button onClick={() => setShowModal(false)} className="text-neutral-400"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleAddBranch} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Branch Name *</label>
                <input required value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Pune Flagship" className="w-full border border-border rounded-xl px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Branch Code *</label>
                  <input required value={code} onChange={(e) => setCode(e.target.value)} placeholder="PUNE-03" className="w-full border border-border rounded-xl px-3 py-2 uppercase" />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Invoice Prefix *</label>
                  <input required value={invoicePrefix} onChange={(e) => setInvoicePrefix(e.target.value)} placeholder="SM-PUN" className="w-full border border-border rounded-xl px-3 py-2 uppercase" />
                </div>
              </div>
              <div>
                <label className="font-semibold block mb-1">Address *</label>
                <input required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="MG Road, Camp" className="w-full border border-border rounded-xl px-3 py-2" />
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-xl font-bold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-gold-600 hover:bg-gold-700 text-white font-bold rounded-xl shadow-gold">Create Branch</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
