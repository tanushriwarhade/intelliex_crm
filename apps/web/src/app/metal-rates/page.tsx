'use client';

import React, { useState, useEffect } from 'react';
import {
  TrendingUp,
  Clock,
  ShieldAlert,
  Save,
  CheckCircle2,
  Calendar,
  Sparkles,
  Coins,
  History,
  ArrowUpRight,
} from 'lucide-react';
import { apiRequest, formatCurrencyINR } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function MetalRatesPage() {
  const { user } = useAuth();
  const [rates, setRates] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedRate, setSelectedRate] = useState<any>(null);
  const [newRateValue, setNewRateValue] = useState<number>(0);
  const [updateNotes, setUpdateNotes] = useState('');
  const [isUpdating, setIsUpdating] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  async function loadRates() {
    setIsLoading(true);
    try {
      const res = await apiRequest('/metal-rates/latest');
      if (res.success) setRates(res.data);
    } catch (err) {
      console.error('Failed to load rates', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadRates();
  }, []);

  async function handleUpdateRate(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRate || newRateValue <= 0) return;

    setIsUpdating(true);
    try {
      const res = await apiRequest('/metal-rates', {
        method: 'POST',
        body: JSON.stringify({
          metalType: selectedRate.metalType,
          ratePerGram: Number(newRateValue),
          notes: updateNotes || 'Manual daily board update',
        }),
      });

      if (res.success) {
        setSuccessMsg(res.message || 'Metal rate updated!');
        setSelectedRate(null);
        loadRates();
        setTimeout(() => setSuccessMsg(''), 4000);
      }
    } catch (err: any) {
      alert(`Error updating rate: ${err.message}`);
    } finally {
      setIsUpdating(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
              Live Gold & Metal Rate Board
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 border border-emerald-200">
              Active Bullion Feed
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Authoritative benchmark rates applied during POS item billing, gold valuation, and exchange calculations.
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-neutral-600 bg-neutral-50 px-3 py-2 rounded-xl border border-border">
          <Clock className="w-4 h-4 text-neutral-400" />
          <span>Last sync: Today 10:00 AM IST</span>
        </div>
      </div>

      {successMsg && (
        <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center gap-2 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          <span>{successMsg}</span>
        </div>
      )}

      {/* Live Rate Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {rates.map((rate) => {
          const isGold = rate.metalType.startsWith('GOLD');
          const isSilver = rate.metalType === 'SILVER';

          return (
            <div
              key={rate.metalType}
              className={`p-5 rounded-2xl border bg-white shadow-subtle flex flex-col justify-between transition-all hover:shadow-card ${
                isGold ? 'border-amber-200 hover:border-gold-500' : 'border-border'
              }`}
            >
              <div>
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isGold
                        ? 'bg-amber-100 text-amber-800'
                        : isSilver
                        ? 'bg-neutral-200 text-neutral-800'
                        : 'bg-purple-100 text-purple-800'
                    }`}
                  >
                    {rate.metalType}
                  </span>
                  <Coins className="w-4 h-4 text-neutral-300" />
                </div>

                <div className="font-bold text-sm text-neutral-900 mt-3">{rate.name}</div>
                <div className="text-[11px] text-neutral-400 mt-0.5">{rate.notes}</div>

                <div className="mt-4">
                  <div className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                    Rate per Gram
                  </div>
                  <div className="text-2xl font-extrabold text-neutral-900 mt-0.5">
                    ₹{rate.ratePerGram.toLocaleString('en-IN')}
                    <span className="text-xs font-semibold text-neutral-400 ml-1">/g</span>
                  </div>
                </div>
              </div>

              <div className="mt-5 pt-3 border-t border-neutral-100 flex items-center justify-between">
                <span className="text-[10px] text-neutral-400 font-mono">
                  Eff: {new Date(rate.effectiveDate).toLocaleDateString('en-IN')}
                </span>
                <button
                  onClick={() => {
                    setSelectedRate(rate);
                    setNewRateValue(rate.ratePerGram);
                    setUpdateNotes('');
                  }}
                  className="px-3 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs transition-colors"
                >
                  Update Rate
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* UPDATE RATE DIALOG */}
      {selectedRate && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-border">
              <div>
                <h3 className="font-extrabold text-sm text-neutral-900">Update Metal Benchmark</h3>
                <p className="text-[11px] text-neutral-500">{selectedRate.name}</p>
              </div>
              <button
                onClick={() => setSelectedRate(null)}
                className="text-neutral-400 hover:text-neutral-600 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleUpdateRate} className="space-y-3 text-xs">
              <div>
                <label className="font-semibold text-neutral-700 block mb-1">
                  New Rate per Gram (INR)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  value={newRateValue}
                  onChange={(e) => setNewRateValue(Number(e.target.value))}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-extrabold text-base text-neutral-900 focus:outline-none focus:ring-2 focus:ring-gold-500"
                  required
                />
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Update Notes / Reason</label>
                <input
                  type="text"
                  placeholder="e.g. Afternoon bullion market surge +₹35/g"
                  value={updateNotes}
                  onChange={(e) => setUpdateNotes(e.target.value)}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-medium text-neutral-800"
                />
              </div>

              <div className="p-3 bg-amber-50 rounded-xl border border-amber-200 text-[11px] text-amber-800 flex items-start gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-600 flex-shrink-0 mt-0.5" />
                <span>
                  All subsequent POS invoices and cart calculations will immediately lock this new rate snapshot.
                </span>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedRate(null)}
                  className="px-4 py-2 rounded-xl border border-border font-bold text-neutral-600 hover:bg-neutral-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isUpdating}
                  className="px-4 py-2 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold shadow-gold"
                >
                  {isUpdating ? 'Saving...' : 'Confirm Rate Update'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
