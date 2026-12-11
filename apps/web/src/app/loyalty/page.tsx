'use client';

import React, { useState, useEffect } from 'react';
import {
  Award,
  Sparkles,
  Gift,
  Coins,
  ArrowRight,
  CheckCircle2,
  Users,
} from 'lucide-react';
import { apiRequest, formatCurrencyINR } from '@/lib/api';

export default function LoyaltyPage() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [selectedCustomer, setSelectedCustomer] = useState<any>(null);
  const [redeemPoints, setRedeemPoints] = useState<number>(500);

  async function loadLoyalty() {
    setIsLoading(true);
    try {
      const res = await apiRequest('/loyalty');
      if (res.success) setAccounts(res.data);
    } catch (err) {
      console.error('Failed to load loyalty accounts', err);
    } finally {
      setIsLoading(false);
    }
  }

  useEffect(() => {
    loadLoyalty();
  }, []);

  async function handleRedeem(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedCustomer) return;

    try {
      const res = await apiRequest('/loyalty/redeem', {
        method: 'POST',
        body: JSON.stringify({
          customerId: selectedCustomer.customerId,
          pointsToRedeem: Number(redeemPoints),
        }),
      });

      if (res.success) {
        alert(res.message);
        setSelectedCustomer(null);
        loadLoyalty();
      }
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    }
  }

  const tiers = [
    { name: 'Bronze', minSpend: '₹0', earnRate: '1 pt per ₹100', color: 'from-amber-700 to-amber-900', count: 1 },
    { name: 'Silver', minSpend: '₹1,00,000', earnRate: '1.25 pts per ₹100', color: 'from-slate-400 to-slate-600', count: 0 },
    { name: 'Gold', minSpend: '₹3,00,000', earnRate: '1.5 pts per ₹100', color: 'from-amber-400 to-yellow-600', count: 1 },
    { name: 'Platinum', minSpend: '₹5,00,000', earnRate: '2 pts per ₹100', color: 'from-emerald-400 to-teal-700', count: 1 },
    { name: 'Diamond', minSpend: '₹10,00,000', earnRate: '2.5 pts per ₹100', color: 'from-blue-500 to-indigo-800', count: 1 },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-border shadow-subtle">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">
              Loyalty Club & Patron Rewards
            </h1>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-gold-100 text-gold-800 border border-gold-200">
              5 Elite Membership Tiers
            </span>
          </div>
          <p className="text-xs text-neutral-500 mt-1">
            Automated purchase point accruals, birthday multiplier bonus, and checkout redemption discounts.
          </p>
        </div>
      </div>

      {/* Tiers Visual Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
        {tiers.map((t) => (
          <div
            key={t.name}
            className={`p-4 rounded-2xl bg-gradient-to-br ${t.color} text-white shadow-md flex flex-col justify-between h-36`}
          >
            <div>
              <div className="flex items-center justify-between">
                <Award className="w-5 h-5 text-white/80" />
                <span className="text-[10px] font-bold bg-white/20 px-2 py-0.5 rounded-full">
                  {t.name}
                </span>
              </div>
              <div className="text-base font-extrabold mt-3">{t.name} Tier</div>
              <div className="text-[11px] text-white/80">Min Spend: {t.minSpend}</div>
            </div>

            <div className="text-[10px] text-white/90 font-medium">
              Earn: {t.earnRate}
            </div>
          </div>
        ))}
      </div>

      {/* Accounts Table & Instant Redeem Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-border shadow-subtle overflow-hidden">
          <div className="p-4 border-b border-border bg-neutral-50/50 flex items-center justify-between">
            <span className="text-xs font-bold text-neutral-800">Patron Points Ledger</span>
            <span className="text-[11px] text-neutral-500">1 Point = ₹1.00 Discount</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-border bg-neutral-50/80 font-bold text-neutral-600">
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Tier</th>
                  <th className="py-3 px-4 text-center">Points Balance</th>
                  <th className="py-3 px-4 text-right">Rupee Value</th>
                  <th className="py-3 px-4 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {accounts.map((acc) => (
                  <tr key={acc.id} className="hover:bg-neutral-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-bold text-neutral-900">
                      <div>{acc.customerName}</div>
                      <div className="text-[10px] text-neutral-400 font-normal">{acc.customerPhone}</div>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-gold-700">
                      {acc.tier}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <span className="font-extrabold text-neutral-900 bg-gold-100/60 text-gold-900 px-2.5 py-1 rounded-full text-xs">
                        {acc.pointsBalance} pts
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-extrabold text-emerald-600">
                      {formatCurrencyINR(acc.rupeeValue)}
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => setSelectedCustomer(acc)}
                        className="px-3 py-1 rounded-lg bg-neutral-900 hover:bg-neutral-800 text-white font-bold text-xs"
                      >
                        Redeem
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Redeem Simulator */}
        <div className="lg:col-span-4 bg-white p-6 rounded-2xl border border-border shadow-subtle space-y-4">
          <h2 className="text-sm font-bold text-neutral-900 pb-3 border-b border-border">
            Points Redemption Checkout
          </h2>

          {selectedCustomer ? (
            <form onSubmit={handleRedeem} className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-neutral-100 space-y-1">
                <div className="font-bold text-neutral-900">{selectedCustomer.customerName}</div>
                <div className="text-neutral-500">Available: {selectedCustomer.pointsBalance} Points</div>
              </div>

              <div>
                <label className="font-semibold text-neutral-700 block mb-1">Points to Redeem</label>
                <input
                  type="number"
                  min="1"
                  max={selectedCustomer.pointsBalance}
                  value={redeemPoints}
                  onChange={(e) => setRedeemPoints(Number(e.target.value))}
                  className="w-full bg-white border border-border rounded-xl px-3 py-2 font-bold text-neutral-900"
                />
              </div>

              <div className="p-3 bg-emerald-50 rounded-xl border border-emerald-200 text-emerald-800 text-xs font-semibold">
                Discount to deduct: {formatCurrencyINR(redeemPoints * 1.0)}
              </div>

              <div className="pt-2 flex gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCustomer(null)}
                  className="w-1/2 py-2 rounded-xl border border-border font-bold text-neutral-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 py-2 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-bold shadow-gold"
                >
                  Apply Points
                </button>
              </div>
            </form>
          ) : (
            <div className="h-44 flex flex-col items-center justify-center text-center text-neutral-400 text-xs">
              <Gift className="w-8 h-8 text-neutral-300 mb-2" />
              <span>Select any patron from the table to process point redemptions.</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
