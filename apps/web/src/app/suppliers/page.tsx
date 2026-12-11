'use client';

import React, { useState, useEffect } from 'react';
import { Building2, Plus, Phone, Mail, MapPin, X } from 'lucide-react';
import { apiRequest, formatCurrencyINR } from '@/lib/api';

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [showModal, setShowModal] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('Mumbai');
  const [gstin, setGstin] = useState('');

  async function loadSuppliers() {
    try {
      const res = await apiRequest('/suppliers');
      if (res.success) setSuppliers(res.data);
    } catch (e) {
      console.error(e);
    }
  }

  useEffect(() => {
    loadSuppliers();
  }, []);

  async function handleAddSupplier(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest('/suppliers', {
        method: 'POST',
        body: JSON.stringify({ companyName, contactPerson, phone, city, gstin }),
      });
      if (res.success) {
        alert(res.message);
        setShowModal(false);
        setCompanyName('');
        setContactPerson('');
        setPhone('');
        loadSuppliers();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">Suppliers & Bullion Refiners</h1>
          <p className="text-xs text-neutral-500 mt-1">Jewellery manufacturers, bullion dealers, diamond suppliers, and outstanding balances.</p>
        </div>
        <button
          onClick={() => setShowModal(true)}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold text-xs shadow-gold"
        >
          <Plus className="w-4 h-4" />
          <span>Add Supplier</span>
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {suppliers.map((s) => (
          <div key={s.id} className="p-5 rounded-2xl border border-border bg-white shadow-subtle space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-bold text-neutral-400 bg-neutral-100 px-2 py-0.5 rounded">
                {s.code}
              </span>
              <span className="text-[10px] font-bold text-neutral-500">{s.city}, {s.state}</span>
            </div>
            <div className="font-bold text-sm text-neutral-900">{s.companyName}</div>
            <div className="text-xs text-neutral-600 font-medium">Contact: {s.contactPerson || 'Sales Desk'}</div>
            <div className="text-xs text-neutral-500">Phone: {s.phone}</div>
            <div className="pt-2 border-t border-border flex justify-between text-xs">
              <span className="text-neutral-500">Balance Due:</span>
              <span className="font-extrabold text-amber-600">{formatCurrencyINR(s.outstandingBalance)}</span>
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <h3 className="font-extrabold text-sm text-neutral-900">Add Supplier / Bullion Dealer</h3>
              <button onClick={() => setShowModal(false)} className="text-neutral-400"><X className="w-4 h-4" /></button>
            </div>
            <form onSubmit={handleAddSupplier} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold block mb-1">Company Name *</label>
                <input required value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="e.g. Surat Gems LLP" className="w-full border border-border rounded-xl px-3 py-2" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-semibold block mb-1">Contact Person</label>
                  <input value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="Mr. Pravin" className="w-full border border-border rounded-xl px-3 py-2" />
                </div>
                <div>
                  <label className="font-semibold block mb-1">Phone *</label>
                  <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98200..." className="w-full border border-border rounded-xl px-3 py-2" />
                </div>
              </div>
              <div className="pt-2 flex justify-end gap-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 border rounded-xl font-bold">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-gold-600 hover:bg-gold-700 text-white font-bold rounded-xl shadow-gold">Save Supplier</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
