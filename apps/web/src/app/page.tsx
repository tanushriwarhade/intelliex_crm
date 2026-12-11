'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  DollarSign,
  Users,
  AlertCircle,
  PackageCheck,
  Wrench,
  Sparkles,
  ArrowUpRight,
  ShieldCheck,
  Scale,
  Gem,
  Coins,
  Store,
  Calendar,
  Clock,
  ChevronRight,
  ArrowDownRight,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { apiRequest, formatCurrencyINR } from '@/lib/api';
import { useAuth } from '@/lib/auth-context';

export default function DashboardPage() {
  const { business, activeBranch, token } = useAuth();
  const [data, setData] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [timeRange, setTimeRange] = useState('this_month');

  useEffect(() => {
    async function loadDashboard() {
      setIsLoading(true);
      try {
        const res = await apiRequest('/dashboard/metrics');
        if (res.success) {
          setData(res.data);
        }
      } catch (err) {
        console.error('Failed to load dashboard metrics', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadDashboard();
  }, [timeRange, token]);

  if (isLoading || !data) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="flex flex-col items-center gap-2">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gold-600"></div>
          <span className="text-xs text-neutral-400 font-medium">Syncing showroom ledger...</span>
        </div>
      </div>
    );
  }

  const { kpis, charts, bestSellers, topStaff } = data;

  return (
    <div className="space-y-4">
      {/* Sleek Header & Time Range Filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white px-4 py-3 rounded-xl border border-neutral-200/80 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-gold-50 border border-gold-200/60 flex items-center justify-center text-gold-700">
            <Store className="w-4 h-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-bold text-neutral-900 tracking-tight">
                Executive Overview
              </h1>
              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-md bg-gold-50 text-gold-800 border border-gold-200/70">
                {activeBranch?.name || business?.tradeName || 'Main Showroom'}
              </span>
            </div>
            <p className="text-[11px] text-neutral-500">
              Live showroom revenue, vault stock, karigar work, and customer credit ledger.
            </p>
          </div>
        </div>

        {/* Action Controls & Filter */}
        <div className="flex items-center gap-2">
          <div className="flex bg-neutral-100 p-0.5 rounded-lg text-xs font-medium text-neutral-600">
            {[
              { id: 'today', label: 'Today' },
              { id: 'this_week', label: 'Week' },
              { id: 'this_month', label: 'Month' },
              { id: 'all_time', label: 'All' },
            ].map((t) => (
              <button
                key={t.id}
                onClick={() => setTimeRange(t.id)}
                className={`px-2.5 py-1 rounded-md text-[11px] transition-all ${
                  timeRange === t.id
                    ? 'bg-white text-neutral-900 shadow-xs font-bold'
                    : 'hover:text-neutral-900'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <Link
            href="/pos"
            className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gold-600 hover:bg-gold-700 text-white font-semibold text-xs shadow-gold transition-all"
          >
            <span>+ POS Sale</span>
          </Link>
        </div>
      </div>

      {/* Primary KPI Grid (Linear / Stripe style compact cards) */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {/* KPI 1: Today Sales */}
        <div className="bg-white p-3.5 rounded-xl border border-neutral-200/80 shadow-xs hover:border-gold-300 transition-all">
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Today Sales</span>
            <div className="w-6 h-6 rounded-md bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-lg font-bold text-neutral-900 tracking-tight">
            {formatCurrencyINR(kpis.todaySales)}
          </div>
          <div className="flex items-center gap-1 text-[11px] text-emerald-600 font-medium mt-1">
            <ArrowUpRight className="w-3 h-3" />
            <span>+18.4% vs yday</span>
          </div>
        </div>

        {/* KPI 2: Month Revenue */}
        <div className="bg-white p-3.5 rounded-xl border border-neutral-200/80 shadow-xs hover:border-gold-300 transition-all">
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Month Revenue</span>
            <div className="w-6 h-6 rounded-md bg-gold-50 text-gold-600 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-lg font-bold text-neutral-900 tracking-tight">
            {formatCurrencyINR(kpis.monthSales)}
          </div>
          <div className="text-[11px] text-neutral-500 mt-1 truncate">
            Paid: <span className="font-semibold text-neutral-800">{formatCurrencyINR(kpis.totalPaid)}</span>
          </div>
        </div>

        {/* KPI 3: Outstanding Customer Due */}
        <div className="bg-white p-3.5 rounded-xl border border-neutral-200/80 shadow-xs hover:border-amber-300 transition-all">
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Customer Due</span>
            <div className="w-6 h-6 rounded-md bg-amber-50 text-amber-600 flex items-center justify-center">
              <AlertCircle className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-lg font-bold text-amber-600 tracking-tight">
            {formatCurrencyINR(kpis.totalOutstanding)}
          </div>
          <div className="text-[11px] text-neutral-500 mt-1 truncate">
            From custom orders & credit
          </div>
        </div>

        {/* KPI 4: Vault Stock Value */}
        <div className="bg-white p-3.5 rounded-xl border border-neutral-200/80 shadow-xs hover:border-blue-300 transition-all">
          <div className="flex items-center justify-between text-neutral-500 mb-1">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-500">Vault Valuation</span>
            <div className="w-6 h-6 rounded-md bg-blue-50 text-blue-600 flex items-center justify-center">
              <Scale className="w-3.5 h-3.5" />
            </div>
          </div>
          <div className="text-lg font-bold text-neutral-900 tracking-tight">
            {formatCurrencyINR(kpis.totalInventoryValue)}
          </div>
          <div className="text-[11px] text-neutral-500 mt-1 truncate">
            {kpis.lowStockAlerts} items near threshold
          </div>
        </div>
      </div>

      {/* Compact Vault & Physical Metal Strip (Streamlined Single Ribbon) */}
      <div className="bg-white rounded-xl border border-neutral-200/80 shadow-xs p-3">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 divide-y md:divide-y-0 md:divide-x divide-neutral-100">
          {/* Gold Vault */}
          <div className="flex items-center gap-2.5 pt-2 md:pt-0">
            <div className="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200/60 flex items-center justify-center text-amber-700 shrink-0">
              <Coins className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Gold In Stock</div>
              <div className="text-sm font-bold text-neutral-900">{kpis.goldStockGrams} g</div>
              <div className="text-[10px] text-amber-700 font-medium">22K / 18K Hallmarked</div>
            </div>
          </div>

          {/* Diamond Vault */}
          <div className="flex items-center gap-2.5 pt-2 md:pt-0 md:pl-3">
            <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200/60 flex items-center justify-center text-sky-700 shrink-0">
              <Gem className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Diamonds</div>
              <div className="text-sm font-bold text-neutral-900">{kpis.diamondCarats} Cts</div>
              <div className="text-[10px] text-sky-700 font-medium">IGI / GIA Certified</div>
            </div>
          </div>

          {/* Silver Vault */}
          <div className="flex items-center gap-2.5 pt-2 md:pt-0 md:pl-3">
            <div className="w-8 h-8 rounded-lg bg-neutral-100 border border-neutral-200 flex items-center justify-center text-neutral-700 shrink-0">
              <Scale className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Pure Silver</div>
              <div className="text-sm font-bold text-neutral-900">{kpis.silverStockGrams} g</div>
              <div className="text-[10px] text-neutral-600 font-medium">92.5 Sterling Utensils</div>
            </div>
          </div>

          {/* Workshop Pipeline */}
          <div className="flex items-center gap-2.5 pt-2 md:pt-0 md:pl-3">
            <div className="w-8 h-8 rounded-lg bg-purple-50 border border-purple-200/60 flex items-center justify-center text-purple-700 shrink-0">
              <Wrench className="w-4 h-4" />
            </div>
            <div>
              <div className="text-[10px] font-semibold uppercase tracking-wider text-neutral-400">Active Atelier</div>
              <div className="text-sm font-bold text-neutral-900">
                {kpis.pendingOrders + kpis.pendingRepairs} In Progress
              </div>
              <div className="text-[10px] text-purple-700 font-medium">
                {kpis.pendingOrders} Custom • {kpis.pendingRepairs} Repairs
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Analytics & Charts Section (Refined Proportions) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* Daily Sales Bar Chart */}
        <div className="lg:col-span-2 bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-700">Daily Revenue Trend</h2>
              <p className="text-[11px] text-neutral-400">7-day showroom billing revenue (INR)</p>
            </div>
            <span className="text-[10px] font-semibold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/60">
              Live POS Feed
            </span>
          </div>

          <div className="h-48 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.dailySales} margin={{ top: 5, right: 5, left: -10, bottom: 0 }}>
                <XAxis dataKey="day" stroke="#9CA3AF" fontSize={10} tickLine={false} />
                <YAxis
                  stroke="#9CA3AF"
                  fontSize={10}
                  tickLine={false}
                  tickFormatter={(val) => `₹${(val / 1000).toFixed(0)}k`}
                />
                <Tooltip
                  formatter={(value: any) => [formatCurrencyINR(value), 'Revenue']}
                  contentStyle={{
                    backgroundColor: '#fff',
                    borderRadius: '8px',
                    borderColor: '#E5E7EB',
                    fontSize: '11px',
                    padding: '6px 10px',
                  }}
                />
                <Bar dataKey="sales" fill="#B8860B" radius={[4, 4, 0, 0]} maxBarSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Breakdown Pie Chart */}
        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-700">Sales by Metal</h2>
              <p className="text-[11px] text-neutral-400">Gross revenue share</p>
            </div>
          </div>

          <div className="h-36 w-full my-auto">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={charts.categorySales}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  innerRadius={40}
                  outerRadius={58}
                  paddingAngle={3}
                >
                  {charts.categorySales.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.fill || '#D4AF37'} />
                  ))}
                </Pie>
                <Tooltip
                  formatter={(value: any) => formatCurrencyINR(value)}
                  contentStyle={{
                    backgroundColor: '#fff',
                    borderRadius: '8px',
                    borderColor: '#E5E7EB',
                    fontSize: '11px',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-2 gap-1.5 pt-2 border-t border-neutral-100">
            {charts.categorySales.map((cat: any) => (
              <div key={cat.name} className="flex items-center justify-between text-[11px] px-1.5 py-0.5 rounded bg-neutral-50">
                <div className="flex items-center gap-1.5 truncate">
                  <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: cat.fill }} />
                  <span className="text-neutral-600 truncate">{cat.name}</span>
                </div>
                <span className="font-semibold text-neutral-900">{cat.percentage}%</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Operational Highlights Grid (Compact Tables) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Fast Moving Jewellery */}
        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs">
          <div className="flex items-center justify-between mb-2.5">
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-700">Fast Moving Jewellery</h2>
              <p className="text-[11px] text-neutral-400">Highest velocity retail SKUs</p>
            </div>
            <Link href="/inventory" className="text-[11px] font-semibold text-gold-700 hover:text-gold-800">
              Vault Catalog →
            </Link>
          </div>

          <div className="space-y-1.5">
            {bestSellers.map((item: any) => (
              <div
                key={item.id}
                className="flex items-center justify-between px-3 py-2 rounded-lg bg-neutral-50/70 hover:bg-neutral-100/80 transition-colors"
              >
                <div className="min-w-0 pr-2">
                  <div className="text-xs font-semibold text-neutral-900 truncate">{item.name}</div>
                  <div className="text-[10px] text-neutral-500">
                    SKU: {item.sku} • <span className="font-medium text-gold-700">{item.metalType}</span>
                  </div>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-neutral-900">{formatCurrencyINR(item.price)}</div>
                  <div className="text-[10px] text-neutral-500">{item.unitsSold} units billed</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Floor Leaders & Workshop Status */}
        <div className="bg-white p-4 rounded-xl border border-neutral-200/80 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <div>
                <h2 className="text-xs font-bold uppercase tracking-wider text-neutral-700">Showroom Sales Leaders</h2>
                <p className="text-[11px] text-neutral-400">Staff volume & closed counter tickets</p>
              </div>
              <Link href="/employees" className="text-[11px] font-semibold text-gold-700 hover:text-gold-800">
                Staff Roster →
              </Link>
            </div>

            <div className="space-y-1.5">
              {topStaff.map((staff: any) => (
                <div
                  key={staff.id}
                  className="flex items-center justify-between px-3 py-2 rounded-lg bg-neutral-50/70 hover:bg-neutral-100/80 transition-colors"
                >
                  <div className="flex items-center gap-2.5 min-w-0 pr-2">
                    <div className="w-6 h-6 rounded-md bg-gold-100 text-gold-800 font-bold text-[10px] flex items-center justify-center shrink-0">
                      {staff.name.charAt(0)}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-neutral-900 truncate">{staff.name}</div>
                      <div className="text-[10px] text-neutral-400 truncate">{staff.designation}</div>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-xs font-bold text-emerald-600">{formatCurrencyINR(staff.salesVolume)}</div>
                    <div className="text-[10px] text-neutral-400">{staff.ordersClosed} sales closed</div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Operations status */}
          <div className="mt-3 pt-2.5 border-t border-neutral-100 grid grid-cols-2 gap-2">
            <Link
              href="/repairs"
              className="p-2 rounded-lg bg-amber-50/70 border border-amber-200/50 hover:bg-amber-100/60 transition-colors flex items-center justify-between"
            >
              <div>
                <div className="text-[9px] font-bold text-amber-800 uppercase">Karigar Repairs</div>
                <div className="text-sm font-bold text-neutral-900">{kpis.pendingRepairs} Open Tickets</div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-amber-700" />
            </Link>

            <Link
              href="/custom-orders"
              className="p-2 rounded-lg bg-sky-50/70 border border-sky-200/50 hover:bg-sky-100/60 transition-colors flex items-center justify-between"
            >
              <div>
                <div className="text-[9px] font-bold text-sky-800 uppercase">Custom Atelier</div>
                <div className="text-sm font-bold text-neutral-900">{kpis.pendingOrders} in Crafting</div>
              </div>
              <ChevronRight className="w-3.5 h-3.5 text-sky-700" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
