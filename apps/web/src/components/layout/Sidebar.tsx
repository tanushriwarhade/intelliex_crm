'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Boxes,
  TrendingUp,
  Users,
  Award,
  Sparkles,
  Wrench,
  Truck,
  Building2,
  Receipt,
  UserCheck,
  CheckSquare,
  BarChart3,
  MessageCircle,
  GitFork,
  Settings,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

export default function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);
  const { user, switchRoleDemo } = useAuth();

  const navigation = [
    {
      group: 'MAIN ERP',
      items: [
        { name: 'Dashboard', href: '/', icon: LayoutDashboard },
        { name: 'POS Billing', href: '/pos', icon: ShoppingCart, badge: 'FAST' },
        { name: 'Jewellery Inventory', href: '/inventory', icon: Boxes },
        { name: 'Live Metal Rates', href: '/metal-rates', icon: TrendingUp },
      ],
    },
    {
      group: 'CUSTOMER & CRAFT',
      items: [
        { name: 'Customer CRM', href: '/customers', icon: Users },
        { name: 'Loyalty Rewards', href: '/loyalty', icon: Award },
        { name: 'Custom Orders', href: '/custom-orders', icon: Sparkles },
        { name: 'Repairs & Karigar', href: '/repairs', icon: Wrench },
      ],
    },
    {
      group: 'SUPPLY & WORKFORCE',
      items: [
        { name: 'Purchases', href: '/purchases', icon: Truck },
        { name: 'Suppliers', href: '/suppliers', icon: Building2 },
        { name: 'Staff & Attendance', href: '/employees', icon: UserCheck },
        { name: 'Tasks & Follow-ups', href: '/tasks', icon: CheckSquare },
      ],
    },
    {
      group: 'FINANCE & CHANNELS',
      items: [
        { name: 'Accounting & P&L', href: '/accounting', icon: Receipt },
        { name: 'Reports & Analytics', href: '/reports', icon: BarChart3 },
        { name: 'WhatsApp Cloud', href: '/whatsapp', icon: MessageCircle, badge: 'META' },
        { name: 'Multi-Branch', href: '/branches', icon: GitFork },
        { name: 'Settings', href: '/settings', icon: Settings },
      ],
    },
  ];

  return (
    <aside
      className={`fixed top-0 left-0 z-40 h-screen transition-all duration-300 bg-white border-r border-border flex flex-col ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Brand Header */}
      <div className="h-16 flex items-center justify-between px-4 border-b border-border">
        {!isCollapsed ? (
          <Link href="/" className="flex items-center min-w-0 pr-2">
            <img
              src="/images/intelliex-logo.png"
              alt="IntellieX Software"
              className="h-9 w-auto max-w-[172px] object-contain mix-blend-multiply"
            />
          </Link>
        ) : (
          <Link href="/" className="mx-auto flex items-center justify-center">
            <img
              src="/images/intelliex-mark.png"
              alt="IntellieX"
              className="w-8 h-8 object-contain mix-blend-multiply"
            />
          </Link>
        )}

        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 rounded-md hover:bg-neutral-100 text-neutral-500 transition-colors"
          title={isCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
        >
          {isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
        </button>
      </div>

      {/* Navigation Links */}
      <div className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
        {navigation.map((group, idx) => (
          <div key={idx} className="space-y-1">
            {!isCollapsed && (
              <div className="px-3 text-[10px] font-bold text-neutral-400 uppercase tracking-wider mb-2">
                {group.group}
              </div>
            )}
            {group.items.map((item) => {
              const isActive = pathname === item.href;
              const Icon = item.icon;

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-semibold transition-all duration-150 ${
                    isActive
                      ? 'bg-gold-50 text-gold-700 shadow-sm border border-gold-200/60 font-bold'
                      : 'text-neutral-600 hover:bg-neutral-50 hover:text-neutral-900'
                  }`}
                  title={isCollapsed ? item.name : undefined}
                >
                  <Icon
                    className={`w-4 h-4 flex-shrink-0 ${
                      isActive ? 'text-gold-600' : 'text-neutral-400 group-hover:text-neutral-600'
                    }`}
                  />
                  {!isCollapsed && (
                    <span className="flex-1 truncate">{item.name}</span>
                  )}
                  {!isCollapsed && item.badge && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                        item.badge === 'FAST'
                          ? 'bg-amber-100 text-amber-800'
                          : 'bg-emerald-100 text-emerald-800'
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        ))}
      </div>

      {/* Role Switcher for Evaluation */}
      {!isCollapsed && (
        <div className="p-3 bg-neutral-50 border-t border-border">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-[10px] font-bold text-neutral-500 uppercase flex items-center gap-1">
              <ShieldCheck className="w-3 h-3 text-gold-600" /> Demo Role Switcher
            </span>
          </div>
          <select
            value={user?.email || 'owner@swarnamahal.com'}
            onChange={(e) => switchRoleDemo(e.target.value)}
            className="w-full text-[11px] bg-white border border-neutral-300 rounded-md py-1 px-2 font-medium text-neutral-800 focus:outline-none focus:ring-1 focus:ring-gold-500"
          >
            <option value="owner@swarnamahal.com">Owner (Vikramaditya)</option>
            <option value="manager@swarnamahal.com">Store Manager (Ramesh)</option>
            <option value="salesperson@swarnamahal.com">Sales Exec (Kavita)</option>
            <option value="accountant@swarnamahal.com">Accountant (Deepak)</option>
            <option value="inventory@swarnamahal.com">Inventory Head (Sunil)</option>
            <option value="craftsman@swarnamahal.com">Karigar (Bablu)</option>
          </select>
          <div className="text-[9px] text-neutral-400 mt-1">
            Current: <span className="font-semibold text-neutral-700">{user?.roleType || 'BUSINESS_OWNER'}</span>
          </div>
        </div>
      )}
    </aside>
  );
}
