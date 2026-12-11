'use client';

import React, { useState, useEffect } from 'react';
import {
  BarChart3,
  Download,
  Calendar,
  FileSpreadsheet,
  Receipt,
  Boxes,
  Users,
} from 'lucide-react';
import { apiRequest, formatCurrencyINR } from '@/lib/api';

export default function ReportsPage() {
  const [salesReport, setSalesReport] = useState<any[]>([]);
  const [gstReport, setGstReport] = useState<any>(null);
  const [activeReport, setActiveReport] = useState<'sales' | 'gst'>('sales');
  const [isLoading, setIsLoading] = useState(true);

  async function loadReports() {
    setIsLoading(true);
    try {
      const [salesRes, gstRes] = await Promise.all([
        apiRequest('/reports/sales'),
        apiRequest('/reports/gst'),
      ]);
      if (salesRes.success) setSalesReport(salesRes.data);
      if (gstRes.success) setGstReport(gstRes);
    } catch (err) {
      console.error('Failed to load reports', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadReports();
  }, []);

  function handleDownloadCSV(type: string) {
    window.open(`/api/v1/reports/export?type=${type}`, '_blank');
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
              Reports & Business Analytics Center
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-100 text-gold-800 border border-gold-200">
              Audit Ready
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Statutory GST returns, daily bullion billing registers, inventory valuation sheets, and one-click CSV export.
          </p>
        </div>

        {/* Quick CSV Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => handleDownloadCSV('sales')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs"
          >
            <Download className="w-4 h-4" />
            <span>Export Sales CSV</span>
          </button>
          <button
            onClick={() => handleDownloadCSV('inventory')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-border hover:bg-neutral-50 font-bold text-xs text-neutral-700"
          >
            <Download className="w-4 h-4" />
            <span>Inventory CSV</span>
          </button>
        </div>
      </div>

      {/* Switcher Tabs */}
      <div className="flex bg-white p-2 rounded-2xl border border-border shadow-subtle gap-2 text-xs">
        <button
          onClick={() => setActiveReport('sales')}
          className={`px-4 py-2 rounded-xl font-bold transition-all ${
            activeReport === 'sales' ? 'bg-gold-600 text-white shadow-gold' : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          Daily & Monthly Sales Register
        </button>
        <button
          onClick={() => setActiveReport('gst')}
          className={`px-4 py-2 rounded-xl font-bold transition-all ${
            activeReport === 'gst' ? 'bg-gold-600 text-white shadow-gold' : 'text-neutral-600 hover:bg-neutral-100'
          }`}
        >
          GST Statutory Returns Ledger (GSTR-1)
        </button>
      </div>

      {activeReport === 'sales' ? (
        /* Sales Register */
        <div className="bg-white rounded-2xl border border-border shadow-subtle overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-neutral-50/80 font-bold text-neutral-600">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Date</th>
                  <th className="py-3 px-4">Patron Name</th>
                  <th className="py-3 px-4 text-right">Gross Wt</th>
                  <th className="py-3 px-4 text-right">Net Wt</th>
                  <th className="py-3 px-4 text-right">Taxable Value</th>
                  <th className="py-3 px-4 text-right">Total GST (3%)</th>
                  <th className="py-3 px-4 text-right">Grand Total</th>
                  <th className="py-3 px-4 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {salesReport.map((inv, idx) => (
                  <tr key={idx} className="hover:bg-neutral-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-neutral-900">{inv.invoiceNumber}</td>
                    <td className="py-3.5 px-4 text-neutral-500 font-mono text-[11px]">
                      {new Date(inv.date).toLocaleDateString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-neutral-800">{inv.customerName}</td>
                    <td className="py-3.5 px-4 text-right">{inv.grossWeight}g</td>
                    <td className="py-3.5 px-4 text-right">{inv.netWeight}g</td>
                    <td className="py-3.5 px-4 text-right font-medium">{formatCurrencyINR(inv.taxableAmount)}</td>
                    <td className="py-3.5 px-4 text-right font-medium">{formatCurrencyINR(inv.totalTax)}</td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-neutral-900">
                      {formatCurrencyINR(inv.grandTotal)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                        {inv.paymentStatus}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* GST Summary */
        <div className="bg-white rounded-2xl border border-border shadow-subtle overflow-hidden space-y-4 p-6">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 pb-4 border-b border-border">
            <div className="p-4 bg-neutral-50 rounded-xl">
              <span className="text-[10px] font-bold text-neutral-400 uppercase">Total Taxable Value</span>
              <div className="text-xl font-extrabold text-neutral-900 mt-1">
                {formatCurrencyINR(gstReport?.summary?.totalTaxable)}
              </div>
            </div>
            <div className="p-4 bg-neutral-50 rounded-xl">
              <span className="text-[10px] font-bold text-neutral-400 uppercase">CGST (1.5%)</span>
              <div className="text-xl font-extrabold text-neutral-900 mt-1">
                {formatCurrencyINR(gstReport?.summary?.totalCgst)}
              </div>
            </div>
            <div className="p-4 bg-neutral-50 rounded-xl">
              <span className="text-[10px] font-bold text-neutral-400 uppercase">SGST (1.5%)</span>
              <div className="text-xl font-extrabold text-neutral-900 mt-1">
                {formatCurrencyINR(gstReport?.summary?.totalSgst)}
              </div>
            </div>
            <div className="p-4 bg-blue-50/70 rounded-xl border border-blue-200/60">
              <span className="text-[10px] font-bold text-blue-900 uppercase">Total GST Output</span>
              <div className="text-xl font-extrabold text-blue-700 mt-1">
                {formatCurrencyINR(gstReport?.summary?.totalGst)}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-neutral-50/80 font-bold text-neutral-600">
                  <th className="py-3 px-4">Invoice #</th>
                  <th className="py-3 px-4">Customer GSTIN</th>
                  <th className="py-3 px-4 text-right">Taxable</th>
                  <th className="py-3 px-4 text-right">CGST</th>
                  <th className="py-3 px-4 text-right">SGST</th>
                  <th className="py-3 px-4 text-right">Total GST</th>
                  <th className="py-3 px-4 text-right">Invoice Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {gstReport?.data?.map((g: any, i: number) => (
                  <tr key={i} className="hover:bg-neutral-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-neutral-900">{g.invoiceNumber}</td>
                    <td className="py-3.5 px-4 text-neutral-600 font-mono text-[11px]">{g.customerGstin}</td>
                    <td className="py-3.5 px-4 text-right font-medium">{formatCurrencyINR(g.taxableValue)}</td>
                    <td className="py-3.5 px-4 text-right">{formatCurrencyINR(g.cgstAmount)}</td>
                    <td className="py-3.5 px-4 text-right">{formatCurrencyINR(g.sgstAmount)}</td>
                    <td className="py-3.5 px-4 text-right font-bold text-blue-600">{formatCurrencyINR(g.totalGst)}</td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-neutral-900">
                      {formatCurrencyINR(g.invoiceTotal)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
