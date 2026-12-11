'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, ShieldCheck, ArrowRight, Lock, Mail } from 'lucide-react';
import { useAuth } from '@/lib/auth-context';

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [email, setEmail] = useState('owner@swarnamahal.com');
  const [password, setPassword] = useState('Admin@123');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg('');
    try {
      await login(email, password);
      router.push('/');
    } catch (err: any) {
      setErrorMsg(err.message || 'Login failed');
    } finally {
      setIsSubmitting(false);
    }
  }

  function quickLogin(em: string) {
    setEmail(em);
    setPassword('Admin@123');
  }

  return (
    <div className="min-h-screen bg-neutral-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-md w-full p-8 shadow-2xl border border-neutral-200 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl gold-gradient flex items-center justify-center shadow-gold">
            <Sparkles className="w-6 h-6 text-white" />
          </div>
          <h1 className="text-2xl font-extrabold text-neutral-900 tracking-tight">IntellieX Jewellery CRM</h1>
          <p className="text-xs text-neutral-500">Enterprise Retail CRM & Multi-Branch Jewellery ERP SaaS</p>
        </div>

        {errorMsg && (
          <div className="p-3 bg-red-50 text-red-700 text-xs rounded-xl font-bold border border-red-200">
            {errorMsg}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="font-bold text-neutral-700 block mb-1">Email Address</label>
            <div className="relative">
              <Mail className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-300 rounded-xl pl-9 pr-4 py-2.5 font-medium"
              />
            </div>
          </div>

          <div>
            <label className="font-bold text-neutral-700 block mb-1">Password</label>
            <div className="relative">
              <Lock className="w-4 h-4 text-neutral-400 absolute left-3 top-3" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-neutral-50 border border-neutral-300 rounded-xl pl-9 pr-4 py-2.5 font-medium"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="w-full py-3 rounded-xl bg-gold-600 hover:bg-gold-700 text-white font-extrabold shadow-gold flex items-center justify-center gap-2 transition-all"
          >
            <span>{isSubmitting ? 'Signing in...' : 'Sign In to Showroom'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* 1-Click Demo Accounts */}
        <div className="pt-4 border-t border-neutral-200 space-y-2">
          <span className="text-[10px] font-bold text-neutral-400 uppercase tracking-wider block text-center">
            1-Click Demo Accounts (Password: Admin@123)
          </span>
          <div className="grid grid-cols-2 gap-2 text-[10px]">
            <button
              onClick={() => quickLogin('owner@swarnamahal.com')}
              className="p-2 rounded-lg bg-neutral-50 hover:bg-gold-50 border border-neutral-200 text-left font-bold"
            >
              👑 Business Owner
            </button>
            <button
              onClick={() => quickLogin('manager@swarnamahal.com')}
              className="p-2 rounded-lg bg-neutral-50 hover:bg-gold-50 border border-neutral-200 text-left font-bold"
            >
              🏬 Store Manager
            </button>
            <button
              onClick={() => quickLogin('salesperson@swarnamahal.com')}
              className="p-2 rounded-lg bg-neutral-50 hover:bg-gold-50 border border-neutral-200 text-left font-bold"
            >
              💎 Sales Consultant
            </button>
            <button
              onClick={() => quickLogin('craftsman@swarnamahal.com')}
              className="p-2 rounded-lg bg-neutral-50 hover:bg-gold-50 border border-neutral-200 text-left font-bold"
            >
              🛠️ Karigar Craftsman
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
