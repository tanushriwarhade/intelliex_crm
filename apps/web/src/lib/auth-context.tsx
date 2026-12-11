'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest } from './api';

export interface UserContext {
  id: string;
  fullName: string;
  email: string;
  roleType: string;
  branchId?: string;
}

export interface BranchContext {
  id: string;
  name: string;
  code: string;
  invoicePrefix: string;
}

export interface BusinessContext {
  id: string;
  legalName: string;
  tradeName: string;
  gstin?: string;
  logoUrl?: string;
  currency: string;
}

interface AuthContextType {
  user: UserContext | null;
  business: BusinessContext | null;
  activeBranch: BranchContext | null;
  branches: BranchContext[];
  token: string | null;
  isLoading: boolean;
  login: (email: string, pass: string) => Promise<void>;
  logout: () => void;
  setActiveBranch: (branch: BranchContext) => void;
  switchRoleDemo: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserContext | null>(null);
  const [business, setBusiness] = useState<BusinessContext | null>(null);
  const [activeBranch, setActiveBranchState] = useState<BranchContext | null>(null);
  const [branches, setBranches] = useState<BranchContext[]>([]);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize from localStorage or default demo user
  useEffect(() => {
    async function init() {
      const savedToken = localStorage.getItem('intelliex_token');
      if (savedToken) {
        setToken(savedToken);
        try {
          const res = await apiRequest('/auth/me');
          if (res.success && res.data) {
            setUser(res.data.user);
            setBusiness(res.data.business);
            if (res.data.branch) {
              setActiveBranchState(res.data.branch);
            }
          }
        } catch {
          // Token expired or invalid, auto-login demo owner
          await autoLoginDefault();
        }
      } else {
        await autoLoginDefault();
      }

      // Load branches
      try {
        const branchRes = await apiRequest('/branches');
        if (branchRes.success && branchRes.data) {
          setBranches(branchRes.data);
          if (!activeBranch && branchRes.data.length > 0) {
            setActiveBranchState(branchRes.data[0]);
          }
        }
      } catch (e) {
        console.warn('Failed to load branches', e);
      }

      setIsLoading(false);
    }

    init();
  }, []);

  async function autoLoginDefault() {
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: 'owner@swarnamahal.com',
          password: 'Admin@123',
        }),
      });

      if (res.success && res.data) {
        localStorage.setItem('intelliex_token', res.data.accessToken);
        setToken(res.data.accessToken);
        setUser(res.data.user);
        setBusiness(res.data.business);
        if (res.data.branch) {
          setActiveBranchState(res.data.branch);
          localStorage.setItem('intelliex_branch_id', res.data.branch.id);
        }
      }
    } catch (err) {
      console.error('Auto login demo failed:', err);
    }
  }

  async function login(email: string, pass: string) {
    setIsLoading(true);
    try {
      const res = await apiRequest('/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password: pass }),
      });

      if (res.success && res.data) {
        localStorage.setItem('intelliex_token', res.data.accessToken);
        setToken(res.data.accessToken);
        setUser(res.data.user);
        setBusiness(res.data.business);
        if (res.data.branch) {
          setActiveBranchState(res.data.branch);
          localStorage.setItem('intelliex_branch_id', res.data.branch.id);
        }

        // Refresh branch list
        const branchRes = await apiRequest('/branches');
        if (branchRes.success && branchRes.data) {
          setBranches(branchRes.data);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }

  function logout() {
    localStorage.removeItem('intelliex_token');
    localStorage.removeItem('intelliex_branch_id');
    setToken(null);
    setUser(null);
    window.location.href = '/login';
  }

  function setActiveBranch(branch: BranchContext) {
    setActiveBranchState(branch);
    localStorage.setItem('intelliex_branch_id', branch.id);
  }

  async function switchRoleDemo(email: string) {
    await login(email, 'Admin@123');
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        business,
        activeBranch,
        branches,
        token,
        isLoading,
        login,
        logout,
        setActiveBranch,
        switchRoleDemo,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
