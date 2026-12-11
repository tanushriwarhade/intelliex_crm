'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import {
  Bell,
  Search,
  Plus,
  Store,
  ChevronDown,
  LogOut,
  TrendingUp,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';
import { apiRequest } from '@/lib/api';

export default function Header() {
  const { user, business, activeBranch, branches, setActiveBranch, logout, token } = useAuth();
  const [rates, setRates] = useState<any[]>([]);
  const [showBranchMenu, setShowBranchMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    async function loadHeaderData() {
      try {
        const ratesRes = await apiRequest('/metal-rates/latest');
        if (ratesRes?.success && ratesRes.data) setRates(ratesRes.data);
      } catch {
        // Fallback to IBJA defaults silently
      }

      if (token) {
        try {
          const notifRes = await apiRequest('/notifications');
          if (notifRes?.success && notifRes.data) setNotifications(notifRes.data);
        } catch {
          // Ignore until fully logged in
        }
      }
    }
    loadHeaderData();
  }, [token]);

  const gold24k = rates.find((r) => r.metalType === 'GOLD_24K')?.ratePerGram || 7650;
  const gold22k = rates.find((r) => r.metalType === 'GOLD_22K')?.ratePerGram || 7015;
  const silver = rates.find((r) => r.metalType === 'SILVER')?.ratePerGram || 92.5;

  return (
    <header className="h-14 bg-white border-b border-border sticky top-0 z-30 flex items-center justify-between px-4 sm:px-6 shadow-subtle">
      {/* Left: Store & Branch Selector */}
      <div className="flex items-center gap-4">
        <div className="relative">
          <button
            onClick={() => setShowBranchMenu(!showBranchMenu)}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg border border-border bg-neutral-50 hover:bg-neutral-100 transition-colors text-xs font-semibold text-neutral-800"
          >
            <Store className="w-3.5 h-3.5 text-gold-600" />
            <span>{activeBranch?.name || 'Bandra Flagship Showroom'}</span>
            <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
          </button>

          {showBranchMenu && (
            <div className="absolute left-0 mt-2 w-64 bg-white border border-border rounded-xl shadow-lg py-2 z-50">
              <div className="px-3 py-1.5 text-[10px] font-bold text-neutral-400 uppercase tracking-wider">
                Select Active Showroom
              </div>
              {branches.map((b) => (
                <button
                  key={b.id}
                  onClick={() => {
                    setActiveBranch(b);
                    setShowBranchMenu(false);
                  }}
                  className={`w-full text-left px-3 py-2 text-xs font-medium hover:bg-neutral-50 flex items-center justify-between ${
                    activeBranch?.id === b.id ? 'text-gold-700 font-bold bg-gold-50/50' : 'text-neutral-700'
                  }`}
                >
                  <div>
                    <div>{b.name}</div>
                    <div className="text-[10px] text-neutral-400">{b.code} • {b.invoicePrefix}</div>
                  </div>
                  {activeBranch?.id === b.id && (
                    <span className="w-2 h-2 rounded-full bg-gold-600" />
                  )}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Live Bullion Ticker */}
        <div className="hidden lg:flex items-center gap-3 px-3 py-1 rounded-full bg-gold-50/70 border border-gold-200 text-xs">
          <span className="flex items-center gap-1 font-bold text-gold-800 text-[11px]">
            <TrendingUp className="w-3.5 h-3.5 text-gold-600" /> Live Bullion:
          </span>
          <span className="text-[11px] font-medium text-neutral-700">
            Gold 24K: <strong className="text-neutral-900 font-bold">₹{gold24k}/g</strong>
          </span>
          <span className="text-neutral-300">|</span>
          <span className="text-[11px] font-medium text-neutral-700">
            Gold 22K (916): <strong className="text-neutral-900 font-bold">₹{gold22k}/g</strong>
          </span>
          <span className="text-neutral-300">|</span>
          <span className="text-[11px] font-medium text-neutral-700">
            Silver (925): <strong className="text-neutral-900 font-bold">₹{silver}/g</strong>
          </span>
        </div>
      </div>

      {/* Right Actions */}
      <div className="flex items-center gap-3">
        {/* Quick New POS Bill */}
        <Link
          href="/pos"
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-600 hover:bg-gold-700 text-white font-bold text-xs shadow-gold transition-all"
        >
          <Plus className="w-4 h-4" />
          <span>New POS Bill</span>
        </Link>

        {/* Notifications */}
        <div className="relative">
          <button
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="p-2 rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-neutral-700 transition-colors relative"
            title="Notifications & Alerts"
          >
            <Bell className="w-4 h-4" />
            {notifications.filter((n) => !n.isRead).length > 0 && (
              <span className="absolute top-1 right-1 w-2 h-2 rounded-full bg-red-500" />
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-border rounded-xl shadow-lg p-3 z-50">
              <div className="flex items-center justify-between pb-2 border-b border-border mb-2">
                <span className="text-xs font-bold text-neutral-800">Alerts & Reminders</span>
                <span className="text-[10px] text-neutral-400 font-medium">Auto-synced</span>
              </div>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {notifications.slice(0, 4).map((n) => (
                  <div key={n.id} className="p-2 rounded-lg bg-neutral-50 hover:bg-gold-50/40 text-xs">
                    <div className="font-semibold text-neutral-900">{n.title}</div>
                    <div className="text-[11px] text-neutral-600 mt-0.5">{n.message}</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* User Profile Menu */}
        <div className="relative">
          <button
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-2 pl-2 pr-1 py-1 rounded-lg hover:bg-neutral-100 transition-colors"
          >
            <div className="w-7 h-7 rounded-full bg-neutral-900 text-white font-bold text-xs flex items-center justify-center">
              {user?.fullName?.charAt(0) || 'V'}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-bold text-neutral-800 leading-tight">
                {user?.fullName || 'Vikramaditya Verma'}
              </div>
              <div className="text-[10px] text-neutral-500 font-medium">
                {user?.roleType?.replace('_', ' ') || 'BUSINESS OWNER'}
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-neutral-400 ml-1" />
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-52 bg-white border border-border rounded-xl shadow-lg py-2 z-50">
              <div className="px-3 py-2 border-b border-border">
                <div className="text-xs font-bold text-neutral-900">{user?.fullName}</div>
                <div className="text-[11px] text-neutral-500">{user?.email}</div>
                <span className="inline-block mt-1 text-[9px] font-bold bg-gold-100 text-gold-800 px-1.5 py-0.5 rounded">
                  {user?.roleType}
                </span>
              </div>
              <Link
                href="/settings"
                onClick={() => setShowUserMenu(false)}
                className="w-full text-left px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-50 flex items-center gap-2"
              >
                <UserIcon className="w-3.5 h-3.5 text-neutral-400" />
                Store Settings
              </Link>
              <button
                onClick={logout}
                className="w-full text-left px-3 py-2 text-xs font-medium text-red-600 hover:bg-red-50 flex items-center gap-2"
              >
                <LogOut className="w-3.5 h-3.5 text-red-500" />
                Sign Out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
