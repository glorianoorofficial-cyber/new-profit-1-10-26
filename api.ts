
import { OrderBatch, DailyCost, UserAccount } from './types';

/**
 * CLOUD API SERVICE
 * Interacts with the server database for persistent storage.
 * Designed to be fault-tolerant and bypass errors when cloud is not configured.
 */

const getBaseUrl = () => {
  const url = process.env.API_URL;
  if (!url) return '';
  let normalized = url.trim();
  if (!normalized.startsWith('http')) {
    normalized = `https://${normalized}`;
  }
  if (normalized.endsWith('/')) {
    normalized = normalized.slice(0, -1);
  }
  return normalized;
};

const BASE_URL = getBaseUrl();
const API_KEY = process.env.API_KEY || '';

const headers = {
  'Content-Type': 'application/json',
  'apikey': API_KEY,
  'Authorization': `Bearer ${API_KEY}`,
  'Prefer': 'return=representation'
};

export const ApiService = {
  // Authentication
  async login(username: string): Promise<any> {
    const sanitizedUsername = (username || '').trim().toLowerCase();
    
    // Check Cloud first if configured
    if (BASE_URL && API_KEY) {
      try {
        const res = await fetch(`${BASE_URL}/rest/v1/profiles?username=eq.${encodeURIComponent(sanitizedUsername)}&select=*`, { 
          headers,
          signal: AbortSignal.timeout(5000) // 5 second timeout
        });
        
        if (res.ok) {
          const contentType = res.headers.get("content-type");
          if (contentType && contentType.includes("application/json")) {
            const data = await res.json();
            if (Array.isArray(data) && data.length > 0) {
              return data[0];
            }
          }
        }
      } catch (err) {
        console.warn("Cloud login check failed, attempting bootstrap fallback...");
      }
    }

    // BOOTSTRAP RECOVERY: Guaranteed login for 'admin' if database is unreachable or empty
    if (sanitizedUsername === 'admin') {
      return {
        id: 'bootstrap-admin-id',
        username: 'admin',
        password: '1234',
        role: 'admin',
        permissions: ['view_dashboard', 'ad_cost_manager', 'add_entry', 'view_data_sheet', 'view_summary', 'admin_users'],
        isActive: true,
        is_active: true
      };
    }

    return null;
  },

  // Master Data
  async fetchMasterData() {
    if (!BASE_URL) return { pages: [], products: [] };
    try {
      const [pagesRes, productsRes] = await Promise.all([
        fetch(`${BASE_URL}/rest/v1/managed_pages?select=name`, { headers }),
        fetch(`${BASE_URL}/rest/v1/managed_products?select=*`, { headers })
      ]);
      
      const pages = pagesRes.ok ? await pagesRes.json() : [];
      const products = productsRes.ok ? await productsRes.json() : [];

      return { 
        pages: Array.isArray(pages) ? pages.map((p: any) => p.name) : [], 
        products: Array.isArray(products) ? products : []
      };
    } catch (e) {
      return { pages: [], products: [] };
    }
  },

  async savePage(name: string) {
    if (!BASE_URL) return;
    return fetch(`${BASE_URL}/rest/v1/managed_pages`, { method: 'POST', headers, body: JSON.stringify({ name }) });
  },

  async deletePage(name: string) {
    if (!BASE_URL) return;
    return fetch(`${BASE_URL}/rest/v1/managed_pages?name=eq.${encodeURIComponent(name)}`, { method: 'DELETE', headers });
  },

  async saveProduct(name: string, rate: number) {
    if (!BASE_URL) return;
    return fetch(`${BASE_URL}/rest/v1/managed_products`, {
      method: 'POST',
      headers: { ...headers, 'Prefer': 'resolution=merge-duplicates' },
      body: JSON.stringify({ name, rate })
    });
  },

  async deleteProduct(name: string) {
    if (!BASE_URL) return;
    return fetch(`${BASE_URL}/rest/v1/managed_products?name=eq.${encodeURIComponent(name)}`, { method: 'DELETE', headers });
  },

  // Ad & Costs
  async fetchAdCosts(): Promise<DailyCost[]> {
    if (!BASE_URL) return [];
    try {
      const res = await fetch(`${BASE_URL}/rest/v1/ad_costs?select=*&order=date.desc`, { headers });
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  },

  async saveAdCost(cost: DailyCost) {
    if (!BASE_URL) return;
    return fetch(`${BASE_URL}/rest/v1/ad_costs`, {
      method: 'POST',
      headers: { ...headers, 'Prefer': 'resolution=merge-duplicates' },
      body: JSON.stringify(cost)
    });
  },

  async deleteAdCost(id: string) {
    if (!BASE_URL) return;
    return fetch(`${BASE_URL}/rest/v1/ad_costs?id=eq.${id}`, { method: 'DELETE', headers });
  },

  // Orders / Entries
  async fetchEntries(): Promise<OrderBatch[]> {
    if (!BASE_URL) return [];
    try {
      const res = await fetch(`${BASE_URL}/rest/v1/order_batches?select=*&order=date.desc`, { headers });
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  },

  async saveEntry(entry: OrderBatch) {
    if (!BASE_URL) return;
    return fetch(`${BASE_URL}/rest/v1/order_batches`, { method: 'POST', headers, body: JSON.stringify(entry) });
  },

  // Salary & Attendance
  async fetchSalaryConfigs() {
    if (!BASE_URL) return {};
    try {
      const res = await fetch(`${BASE_URL}/rest/v1/salary_configs?select=*`, { headers });
      if (!res.ok) return {};
      const data = await res.json();
      const config: Record<string, any[]> = {};
      if (Array.isArray(data)) {
        data.forEach((item: any) => { config[item.page_name] = item.moderators; });
      }
      return config;
    } catch (e) { return {}; }
  },

  async saveSalaryConfig(pageName: string, moderators: any[]) {
    if (!BASE_URL) return;
    return fetch(`${BASE_URL}/rest/v1/salary_configs`, {
      method: 'POST',
      headers: { ...headers, 'Prefer': 'resolution=merge-duplicates' },
      body: JSON.stringify({ page_name: pageName, moderators })
    });
  },

  async fetchAttendance(): Promise<Record<string, boolean>> {
    if (!BASE_URL) return {};
    try {
      const res = await fetch(`${BASE_URL}/rest/v1/attendance?select=*`, { headers });
      if (!res.ok) return {};
      const data = await res.json();
      const att: Record<string, boolean> = {};
      if (Array.isArray(data)) {
        data.forEach((item: any) => { att[item.key] = item.is_present; });
      }
      return att;
    } catch (e) { return {}; }
  },

  async saveAttendance(key: string, isPresent: boolean) {
    if (!BASE_URL) return;
    return fetch(`${BASE_URL}/rest/v1/attendance`, {
      method: 'POST',
      headers: { ...headers, 'Prefer': 'resolution=merge-duplicates' },
      body: JSON.stringify({ key, is_present: isPresent })
    });
  },

  // Admin Users
  async fetchUsers(): Promise<UserAccount[]> {
    if (!BASE_URL) return [];
    try {
      const res = await fetch(`${BASE_URL}/rest/v1/profiles?select=*`, { headers });
      const data = await res.json();
      return Array.isArray(data) ? data : [];
    } catch (e) { return []; }
  },

  async saveUser(user: UserAccount) {
    if (!BASE_URL) return;
    return fetch(`${BASE_URL}/rest/v1/profiles`, {
      method: 'POST',
      headers: { ...headers, 'Prefer': 'resolution=merge-duplicates' },
      body: JSON.stringify(user)
    });
  },

  async updateUserStatus(id: string, isActive: boolean) {
    if (!BASE_URL) return;
    return fetch(`${BASE_URL}/rest/v1/profiles?id=eq.${id}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({ isActive, is_active: isActive })
    });
  }
};
