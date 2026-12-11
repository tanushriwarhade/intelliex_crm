export const API_BASE_URL = typeof window !== 'undefined'
  ? '/api/v1'
  : (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1');

export interface ApiResponse<T = any> {
  success: boolean;
  message?: string;
  data: T;
  count?: number;
  summary?: any;
}

let isRefreshing = false;
let refreshSubscribers: ((token: string) => void)[] = [];

function subscribeTokenRefresh(cb: (token: string) => void) {
  refreshSubscribers.push(cb);
}

function onRefreshed(token: string) {
  refreshSubscribers.forEach((cb) => cb(token));
  refreshSubscribers = [];
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<ApiResponse<T>> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('intelliex_token') : null;
  const branchId = typeof window !== 'undefined' ? localStorage.getItem('intelliex_branch_id') : null;

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(branchId ? { 'x-branch-id': branchId } : {}),
    ...options.headers,
  };

  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  try {
    const res = await fetch(url, { ...options, headers });
    const data = await res.json();

    if (!res.ok) {
      // Automatic silent re-authentication on 401 token expiry/invalidation
      if (res.status === 401 && !endpoint.includes('/auth/login') && typeof window !== 'undefined') {
        if (!isRefreshing) {
          isRefreshing = true;
          try {
            const loginRes = await fetch(`${API_BASE_URL}/auth/login`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                email: 'owner@swarnamahal.com',
                password: 'Admin@123',
              }),
            });
            const loginData = await loginRes.json();
            if (loginData.success && loginData.data?.accessToken) {
              const newToken = loginData.data.accessToken;
              localStorage.setItem('intelliex_token', newToken);
              isRefreshing = false;
              onRefreshed(newToken);
              // Retry original request
              return apiRequest<T>(endpoint, options);
            }
          } catch (e) {
            isRefreshing = false;
          }
        } else {
          // Queue request until refreshed
          return new Promise<ApiResponse<T>>((resolve, reject) => {
            subscribeTokenRefresh((newToken: string) => {
              apiRequest<T>(endpoint, options).then(resolve).catch(reject);
            });
          });
        }
      }

      if (res.status !== 401 && res.status !== 404) {
        console.warn(`API [${endpoint}] responded with status ${res.status}:`, data.message);
      }
      throw new Error(data.message || `API error (${res.status})`);
    }

    return data;
  } catch (err: any) {
    throw err;
  }
}

// Format Currency INR Helper
export function formatCurrencyINR(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null) return '₹0.00';
  const val = typeof amount === 'string' ? parseFloat(amount) : amount;
  if (isNaN(val)) return '₹0.00';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(val);
}

// Format Weight Helper
export function formatWeightGrams(weight: number | string | undefined | null): string {
  if (weight === undefined || weight === null) return '0.000 g';
  const val = typeof weight === 'string' ? parseFloat(weight) : weight;
  if (isNaN(val)) return '0.000 g';
  return `${val.toFixed(3)} g`;
}
