import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// API Helper Services for FE-BE Communication
export const apiService = {
  // Auth & Onboarding APIs
  async registerOwner(data: { name: string; email: string; password?: string; provider?: string }) {
    try {
      const res = await api.post('/auth/register-owner', data);
      return res.data;
    } catch (err: any) {
      return { success: false, message: err?.response?.data?.message || 'Registrasi owner gagal.' };
    }
  },

  async login(data: { email: string; password: string }) {
    try {
      const res = await api.post('/auth/login', data);
      return res.data;
    } catch (err: any) {
      return { success: false, message: err?.response?.data?.message || 'Email atau password salah.' };
    }
  },

  async googleAuth(token: string, email?: string, name?: string) {
    try {
      const res = await api.post('/auth/google', { token, email, name });
      return res.data;
    } catch (err: any) {
      return { success: false, message: 'Google OAuth gagal.' };
    }
  },

  async setupTenant(data: { tenantName: string; businessType: string; waNumber: string; initialStoreName?: string; ownerId: string }) {
    try {
      const res = await api.post('/auth/setup-tenant', data);
      return res.data;
    } catch (err: any) {
      return { success: false, message: err?.response?.data?.message || 'Pengaturan tenant gagal.' };
    }
  },

  // Subscriptions & Tenant
  async getSubscriptions() {
    try {
      const res = await api.get('/subscriptions');
      return res.data;
    } catch (err) {
      return null;
    }
  },

  async subscribeModule(moduleCode: string) {
    try {
      const res = await api.post('/subscriptions/subscribe', { moduleCode });
      return res.data;
    } catch (err) {
      return { success: false, message: 'Gagal menghubungi backend server.' };
    }
  },

  async unsubscribeModule(moduleCode: string) {
    try {
      const res = await api.post('/subscriptions/unsubscribe', { moduleCode });
      return res.data;
    } catch (err) {
      return { success: false, message: 'Gagal menghubungi backend server.' };
    }
  },

  // DigiPoS API
  async getDigiPosDashboard() {
    try {
      const res = await api.get('/digipos/dashboard');
      return res.data;
    } catch (err) {
      return null;
    }
  },

  async createDigiPosOrder(orderData: { items: Array<{ productId: string; productName: string; quantity: number; price: number }>; paymentMethod: string }) {
    try {
      const res = await api.post('/digipos/orders', orderData);
      return res.data;
    } catch (err) {
      return { success: false, message: 'Gagal memproses transaksi di backend.' };
    }
  },

  // DigiStock API
  async getDigiStockSummary() {
    try {
      const res = await api.get('/digistock/summary');
      return res.data;
    } catch (err) {
      return null;
    }
  },

  // CashDigi API
  async getCashDigiOverview() {
    try {
      const res = await api.get('/cashdigi/overview');
      return res.data;
    } catch (err) {
      return null;
    }
  },

  async scanCashDigiOCR(imageUrl: string) {
    try {
      const res = await api.post('/cashdigi/ocr-scan', { imageUrl });
      return res.data;
    } catch (err) {
      return null;
    }
  },
};
