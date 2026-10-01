import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Request Interceptor: Auto-attach Bearer Token from Tenant or Internal Storage
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    if (typeof window !== 'undefined') {
      // Check internal token if on /internal path or calling /superadmin APIs
      const isInternalPath = window.location.pathname.startsWith('/internal');
      const isSuperAdminEndpoint = config.url?.includes('/superadmin');

      let token = null;

      if (isInternalPath || isSuperAdminEndpoint) {
        const internalStore = localStorage.getItem('digisuite_internal_auth_store');
        if (internalStore) {
          try {
            token = JSON.parse(internalStore)?.internalAccessToken;
          } catch (e) {}
        }
      }

      // Fallback to Tenant Store Token if internal token is null or request is from Tenant FE Portal
      if (!token) {
        const tenantStore = localStorage.getItem('digisuite_tenant_auth_store');
        if (tenantStore) {
          try {
            token = JSON.parse(tenantStore)?.accessToken;
          } catch (e) {}
        }
      }

      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Unified Error Handler & Auto Session Eviction on Deleted User/Tenant
apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error.response?.status;
    
    // Only trigger auto-logout on 401 Unauthorized or 404 Not Found specifically on user profile endpoint
    const isProfileCheckUrl = error.config?.url?.includes('/profile') || error.config?.url?.includes('/auth/me');
    const isAuthEvictionError = status === 401 || (status === 404 && isProfileCheckUrl);

    if (typeof window !== 'undefined' && isAuthEvictionError) {
      const isInternalPath = window.location.pathname.startsWith('/internal');
      const isPublicPath =
        window.location.pathname === '/login' ||
        window.location.pathname === '/register' ||
        window.location.pathname === '/register/tenant' ||
        window.location.pathname === '/internal/login';

      if (!isPublicPath) {
        if (isInternalPath) {
          localStorage.removeItem('digisuite_internal_auth_store');
          window.location.href = '/internal/login?reason=session_expired';
        } else {
          localStorage.removeItem('digisuite_tenant_auth_store');
          window.location.href = '/login?reason=tenant_deleted';
        }
      }
    }

    const message =
      error.response?.data?.message ||
      (Array.isArray(error.response?.data?.message)
        ? error.response?.data?.message.join(', ')
        : error.message) ||
      'Terjadi kesalahan koneksi ke server DigitaSuite.';

    return Promise.reject(new Error(Array.isArray(message) ? message.join(', ') : message));
  }
);
