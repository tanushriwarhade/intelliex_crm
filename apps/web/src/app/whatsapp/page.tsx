'use client';

import React, { useState, useEffect } from 'react';
import {
  MessageCircle,
  Send,
  CheckCircle2,
  Clock,
  Sparkles,
  ShieldCheck,
  Settings,
  Bell,
} from 'lucide-react';
import { apiRequest } from '@/lib/api';

export default function WhatsAppPage() {
  const [templates, setTemplates] = useState<any[]>([]);
  const [messages, setMessages] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Send test state
  const [recipientPhone, setRecipientPhone] = useState('+91 98210 55443');
  const [selectedTemplate, setSelectedTemplate] = useState('invoice_ready_notification');
  const [customerName, setCustomerName] = useState('Rajesh Sharma');
  const [isSending, setIsSending] = useState(false);
  const [sendResult, setSendResult] = useState<any>(null);

  async function loadWhatsApp() {
    setIsLoading(true);
    try {
      const [tmplRes, msgRes] = await Promise.all([
        apiRequest('/whatsapp/templates'),
        apiRequest('/whatsapp/messages'),
      ]);
      if (tmplRes.success) setTemplates(tmplRes.data);
      if (msgRes.success) setMessages(msgRes.data);
    } catch (err) {
      console.error('Failed to load WhatsApp data', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadWhatsApp();
  }, []);

  async function handleSendTest(e: React.FormEvent) {
    e.preventDefault();
    setIsSending(true);
    setSendResult(null);

    try {
      const res = await apiRequest('/whatsapp/send', {
        method: 'POST',
        body: JSON.stringify({
          recipientPhone,
          templateName: selectedTemplate,
          variables: { customer_name: customerName },
          content: `Namaste ${customerName}! Your jewellery notification from Swarna Mahal Jewellers is confirmed.`,
        }),
      });

      setSendResult(res);
      loadWhatsApp();
    } catch (err: any) {
      alert(`Send Error: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
              WhatsApp Business Cloud API
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              Official Meta Cloud Architecture
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Official Meta Cloud API webhook listener, pre-approved transactional templates, and automated customer notifications.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
          <ShieldCheck className="w-4 h-4" />
          <span>Webhook Verified: /api/v1/whatsapp/webhook</span>
        </div>
      </div>

      {/* Grid: Templates & Instant Trigger */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Approved Templates (7 cols) */}
        <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-border shadow-subtle space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-border">
            <h2 className="text-sm font-bold text-neutral-900">Pre-Approved Meta Notification Templates</h2>
            <span className="text-[10px] font-bold text-neutral-400 uppercase">Multi-Variable</span>
          </div>

          <div className="space-y-3">
            {templates.map((t) => (
              <div
                key={t.id}
                onClick={() => setSelectedTemplate(t.name)}
                className={`p-4 rounded-xl border cursor-pointer transition-all ${
                  selectedTemplate === t.name
                    ? 'border-emerald-600 bg-emerald-50/40 shadow-sm'
                    : 'border-border hover:border-neutral-300 bg-neutral-50/40'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-xs font-bold text-neutral-900">{t.name}</span>
                  <span className="text-[9px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800">
                    APPROVED
                  </span>
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed font-sans">{t.bodyText}</p>
                <div className="mt-2 text-[10px] text-neutral-400 font-mono">
                  Category: {t.category} • Language: {t.language}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Trigger Interactive Simulator (5 cols) */}
        <div className="lg:col-span-5 bg-white p-6 rounded-2xl border border-border shadow-subtle space-y-4">
          <h2 className="text-sm font-bold text-neutral-900 pb-3 border-b border-border">
            Send Live Customer Alert
          </h2>

          <form onSubmit={handleSendTest} className="space-y-3 text-xs">
            <div>
              <label className="font-semibold text-neutral-700 block mb-1">Selected Meta Template</label>
              <div className="p-2.5 rounded-xl bg-neutral-100 font-mono font-bold text-neutral-800 text-xs">
                {selectedTemplate}
              </div>
            </div>

            <div>
              <label className="font-semibold text-neutral-700 block mb-1">Customer Mobile *</label>
              <input
                type="text"
                required
                value={recipientPhone}
                onChange={(e) => setRecipientPhone(e.target.value)}
                placeholder="+91 98200..."
                className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
              />
            </div>

            <div>
              <label className="font-semibold text-neutral-700 block mb-1">Recipient Name</label>
              <input
                type="text"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Rajesh Sharma"
                className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium"
              />
            </div>

            <button
              type="submit"
              disabled={isSending}
              className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center justify-center gap-1.5 shadow-sm transition-all"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSending ? 'Transmitting to Meta Cloud...' : 'Trigger WhatsApp Notification'}</span>
            </button>
          </form>

          {sendResult && (
            <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Message Dispatched</span>
              </div>
              <p className="text-[11px] text-emerald-800 leading-snug">{sendResult.message}</p>
            </div>
          )}

          {/* Outbound Delivery Logs */}
          <div className="pt-2 border-t border-border">
            <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block mb-2">
              Recent Message Log
            </span>
            <div className="space-y-2 max-h-48 overflow-y-auto">
              {messages.slice(0, 4).map((m) => (
                <div key={m.id} className="p-2.5 rounded-xl bg-neutral-50 border border-neutral-100 text-[11px]">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-neutral-900">{m.recipientPhone}</span>
                    <span className="text-emerald-700 font-bold">{m.status}</span>
                  </div>
                  <div className="text-neutral-500 text-[10px] mt-0.5 line-clamp-1">{m.content}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
