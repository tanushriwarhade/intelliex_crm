'use client';

import React, { useState, useEffect } from 'react';
import { Settings, Save, Store, ShieldCheck, MessageCircle, FileText } from 'lucide-react';
import { apiRequest } from '@/lib/api';

export default function SettingsPage() {
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [legalName, setLegalName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [gstin, setGstin] = useState('');
  const [defaultGstRate, setDefaultGstRate] = useState(3.0);
  const [invoiceTerms, setInvoiceTerms] = useState('');
  const [metaPhoneNumberId, setMetaPhoneNumberId] = useState('');
  const [metaAccessToken, setMetaAccessToken] = useState('');

  async function loadSettings() {
    setIsLoading(true);
    try {
      const res = await apiRequest('/settings');
      if (res.success && res.data) {
        setData(res.data);
        setLegalName(res.data.business?.legalName || '');
        setTradeName(res.data.business?.tradeName || '');
        setGstin(res.data.business?.gstin || '');
        setDefaultGstRate(Number(res.data.settings?.defaultGstRate || 3.0));
        setInvoiceTerms(res.data.settings?.invoiceTerms || '');
        setMetaPhoneNumberId(res.data.settings?.metaPhoneNumberId || '');
        setMetaAccessToken(res.data.settings?.metaAccessToken || '');
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadSettings();
  }, []);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await apiRequest('/settings', {
        method: 'PUT',
        body: JSON.stringify({
          business: { legalName, tradeName, gstin },
          settings: { defaultGstRate, invoiceTerms, metaPhoneNumberId, metaAccessToken },
        }),
      });
      if (res.success) alert(res.message);
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">Enterprise Store Settings</h1>
        <p className="text-xs text-neutral-500 mt-1">Configure business tax details, terms of sale, and WhatsApp Business API credentials.</p>
      </div>

      <form onSubmit={handleSave} className="bg-white p-6 rounded-2xl border border-border shadow-subtle space-y-6 text-xs">
        {/* Business Profile */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-neutral-900 border-b border-border pb-2 flex items-center gap-2">
            <Store className="w-4 h-4 text-gold-600" /> Business Identity
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="font-semibold block mb-1">Legal Entity Name</label>
              <input value={legalName} onChange={(e) => setLegalName(e.target.value)} className="w-full border border-border rounded-xl px-3 py-2 font-medium" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Showroom Trade Name</label>
              <input value={tradeName} onChange={(e) => setTradeName(e.target.value)} className="w-full border border-border rounded-xl px-3 py-2 font-medium" />
            </div>
          </div>
          <div>
            <label className="font-semibold block mb-1">GSTIN Number</label>
            <input value={gstin} onChange={(e) => setGstin(e.target.value)} className="w-full border border-border rounded-xl px-3 py-2 font-mono uppercase font-bold" />
          </div>
        </div>

        {/* GST & Invoice Terms */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-neutral-900 border-b border-border pb-2 flex items-center gap-2">
            <FileText className="w-4 h-4 text-gold-600" /> Tax & Terms of Sale
          </h2>
          <div>
            <label className="font-semibold block mb-1">Default Jewellery GST %</label>
            <input type="number" step="0.1" value={defaultGstRate} onChange={(e) => setDefaultGstRate(Number(e.target.value))} className="w-32 border border-border rounded-xl px-3 py-2 font-bold" />
          </div>
          <div>
            <label className="font-semibold block mb-1">Invoice Terms & BIS Hallmarking Disclaimers</label>
            <textarea rows={3} value={invoiceTerms} onChange={(e) => setInvoiceTerms(e.target.value)} className="w-full border border-border rounded-xl px-3 py-2 font-sans" />
          </div>
        </div>

        {/* Meta WhatsApp Integration */}
        <div className="space-y-4">
          <h2 className="text-sm font-bold text-neutral-900 border-b border-border pb-2 flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-emerald-600" /> Meta WhatsApp Business Cloud API
          </h2>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="font-semibold block mb-1">Meta Phone Number ID</label>
              <input value={metaPhoneNumberId} onChange={(e) => setMetaPhoneNumberId(e.target.value)} placeholder="e.g. 10982347192834" className="w-full border border-border rounded-xl px-3 py-2 font-mono" />
            </div>
            <div>
              <label className="font-semibold block mb-1">Meta Permanent Access Token</label>
              <input type="password" value={metaAccessToken} onChange={(e) => setMetaAccessToken(e.target.value)} placeholder="EAAG..." className="w-full border border-border rounded-xl px-3 py-2 font-mono" />
            </div>
          </div>
        </div>

        <button type="submit" className="px-6 py-2.5 bg-gold-600 hover:bg-gold-700 text-white font-bold rounded-xl shadow-gold flex items-center gap-2">
          <Save className="w-4 h-4" />
          <span>Save Settings</span>
        </button>
      </form>
    </div>
  );
}
