import { apiClient } from './axios-client';

export interface PosCategoryItem {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  description?: string;
  icon?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PosModifierOptionItem {
  id: string;
  groupId: string;
  name: string;
  priceDelta: number;
  isDefault: boolean;
  sortOrder: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PosModifierGroupItem {
  id: string;
  tenantId: string;
  name: string;
  selectionType: 'SINGLE' | 'MULTIPLE';
  isRequired: boolean;
  minSelect: number;
  maxSelect?: number;
  isActive: boolean;
  options: PosModifierOptionItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PosProductItem {
  id: string;
  tenantId: string;
  outletId?: string;
  categoryId?: string;
  category?: PosCategoryItem;
  sku: string;
  name: string;
  description?: string;
  price: number;
  costPrice: number;
  stock: number;
  unit: string;
  shelfLocation?: string;
  imageUrl?: string;
  isActive: boolean;
  modifierGroups?: PosModifierGroupItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PosCustomerItem {
  id: string;
  tenantId: string;
  name: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
  totalDebt: number;
  totalSpent: number;
  createdAt: string;
  updatedAt: string;
}

export interface PosShiftLogItem {
  id: string;
  tenantId: string;
  outletId: string;
  cashierId: string;
  cashierName: string;
  startingCash: number;
  endingCash: number;
  expectedCash: number;
  difference: number;
  totalCashSales?: number;
  totalQrisSales?: number;
  totalBankSales?: number;
  totalDebtSales?: number;
  totalSales?: number;
  totalOrdersCount?: number;
  status: 'OPEN' | 'CLOSED';
  openedAt: string;
  closedAt?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PosPromoItem {
  id: string;
  tenantId: string;
  code?: string;
  name: string;
  discountType: 'PERCENTAGE' | 'FIXED' | 'BOGO';
  discountValue: number;
  minSubtotal: number;
  buyProductId?: string;
  buyQuantity?: number;
  getProductId?: string;
  getQuantity?: number;
  promoType: 'AUTOMATIC' | 'COUPON';
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PosTableItem {
  id: string;
  tenantId: string;
  outletId?: string;
  tableNumber: string;
  capacity: number;
  status: 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'CLEANING';
  currentOrderId?: string;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PosOrderItem {
  id: string;
  orderId: string;
  productId?: string;
  productName: string;
  sku?: string;
  price: number;
  costPrice: number;
  quantity: number;
  subtotal: number;
  selectedModifiers?: Array<{
    groupId?: string;
    groupName: string;
    optionId?: string;
    name: string;
    priceDelta: number;
  }>;
  notes?: string;
}

export interface PosOrder {
  id: string;
  orderNumber: string;
  tenantId: string;
  outletId?: string;
  shiftId?: string;
  customerId?: string;
  customerName: string;
  tableId?: string;
  tableName?: string;
  orderType?: 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';
  subtotal: number;
  discountAmount: number;
  serviceChargeAmount?: number;
  taxAmount: number;
  totalAmount: number;
  cashAmount: number;
  changeAmount: number;
  paymentMethod: 'CASH' | 'QRIS' | 'TRANSFER' | 'DEBT' | 'SPLIT';
  splitPayments?: Array<{ method: string; amount: number; referenceNumber?: string }>;
  paymentStatus: 'PAID' | 'PENDING';
  orderStatus: 'COMPLETED' | 'CANCELLED' | 'VOID';
  notes?: string;
  createdById?: string;
  createdByName?: string;
  cashierName?: string;
  items: PosOrderItem[];
  createdAt: string;
  updatedAt: string;
}

export interface PosDebtPaymentItem {
  id: string;
  tenantId: string;
  debtId: string;
  cashierId?: string;
  amount: number;
  method: string;
  notes?: string;
  paidAt: string;
}

export interface PosDebtItem {
  id: string;
  tenantId: string;
  outletId: string;
  orderId: string;
  customerId: string;
  createdBy?: string;
  status: 'UNPAID' | 'PARTIAL' | 'PAID';
  totalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  dueDate?: string;
  notes?: string;
  reminderSentAt?: string;
  paidAt?: string;
  customer?: PosCustomerItem;
  payments?: PosDebtPaymentItem[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePosOrderPayload {
  outletId?: string;
  shiftId?: string;
  customerId?: string;
  customerName?: string;
  tableId?: string;
  tableName?: string;
  orderType?: 'DINE_IN' | 'TAKEAWAY' | 'DELIVERY';
  dueDate?: string;
  dpAmount?: number;
  discountAmount?: number;
  serviceChargeAmount?: number;
  taxAmount?: number;
  cashAmount: number;
  paymentMethod: 'CASH' | 'QRIS' | 'TRANSFER' | 'DEBT' | 'SPLIT';
  splitPayments?: Array<{ method: string; amount: number; referenceNumber?: string }>;
  notes?: string;
  items: Array<{
    productId?: string;
    productName: string;
    sku?: string;
    price: number;
    costPrice?: number;
    quantity: number;
    selectedModifiers?: Array<{
      groupId?: string;
      groupName: string;
      optionId?: string;
      name: string;
      priceDelta: number;
    }>;
    notes?: string;
  }>;
}

export const digiPosApi = {
  getDashboard: async (outletId?: string) => {
    const response = await apiClient.get('/digipos/dashboard', { params: { outletId } });
    return response.data;
  },

  getCategories: async (): Promise<PosCategoryItem[]> => {
    const response = await apiClient.get('/digipos/categories');
    return response.data;
  },

  createCategory: async (payload: { code: string; name: string; description?: string; icon?: string }) => {
    const response = await apiClient.post('/digipos/categories', payload);
    return response.data;
  },

  updateCategory: async (id: string, payload: { name?: string; description?: string; icon?: string; isActive?: boolean }) => {
    const response = await apiClient.put(`/digipos/categories/${id}`, payload);
    return response.data;
  },

  deleteCategory: async (id: string) => {
    const response = await apiClient.delete(`/digipos/categories/${id}`);
    return response.data;
  },

  getProducts: async (outletId?: string, categoryId?: string): Promise<PosProductItem[]> => {
    const response = await apiClient.get('/digipos/products', { params: { outletId, categoryId } });
    return response.data;
  },

  createProduct: async (payload: any): Promise<PosProductItem> => {
    const response = await apiClient.post('/digipos/products', payload);
    return response.data;
  },

  updateProduct: async (id: string, payload: any): Promise<PosProductItem> => {
    const response = await apiClient.put(`/digipos/products/${id}`, payload);
    return response.data;
  },

  deleteProduct: async (id: string) => {
    const response = await apiClient.delete(`/digipos/products/${id}`);
    return response.data;
  },

  getModifierGroups: async (): Promise<PosModifierGroupItem[]> => {
    const response = await apiClient.get('/digipos/modifiers');
    return response.data;
  },

  createModifierGroup: async (payload: any): Promise<PosModifierGroupItem> => {
    const response = await apiClient.post('/digipos/modifiers', payload);
    return response.data;
  },

  updateModifierGroup: async (id: string, payload: any): Promise<PosModifierGroupItem> => {
    const response = await apiClient.put(`/digipos/modifiers/${id}`, payload);
    return response.data;
  },

  deleteModifierGroup: async (id: string) => {
    const response = await apiClient.delete(`/digipos/modifiers/${id}`);
    return response.data;
  },

  importProductsExcel: async (rows: any[], outletId?: string) => {
    const response = await apiClient.post('/digipos/products/import-excel', rows, {
      params: { outletId },
    });
    return response.data;
  },

  getActiveShift: async (outletId: string): Promise<PosShiftLogItem | null> => {
    const response = await apiClient.get('/digipos/shifts/active', { params: { outletId } });
    return response.data;
  },

  getShiftHistory: async (outletId?: string): Promise<PosShiftLogItem[]> => {
    const response = await apiClient.get('/digipos/shifts/history', { params: { outletId } });
    return response.data;
  },

  openShift: async (payload: { outletId: string; startingCash: number; notes?: string }): Promise<PosShiftLogItem> => {
    const response = await apiClient.post('/digipos/shifts/open', payload);
    return response.data;
  },

  closeShift: async (shiftId: string, payload: { actualCash: number; notes?: string }): Promise<PosShiftLogItem> => {
    const response = await apiClient.post(`/digipos/shifts/${shiftId}/close`, payload);
    return response.data;
  },

  getCustomers: async (): Promise<PosCustomerItem[]> => {
    const response = await apiClient.get('/digipos/customers');
    return response.data;
  },

  createCustomer: async (payload: { name: string; phoneNumber?: string; email?: string; address?: string }): Promise<PosCustomerItem> => {
    const response = await apiClient.post('/digipos/customers', payload);
    return response.data;
  },

  getOrders: async (outletId?: string): Promise<PosOrder[]> => {
    const response = await apiClient.get('/digipos/orders', { params: { outletId } });
    return response.data;
  },

  createOrder: async (payload: CreatePosOrderPayload): Promise<PosOrder> => {
    const response = await apiClient.post('/digipos/orders', payload);
    return response.data;
  },

  voidOrder: async (id: string, reason?: string): Promise<PosOrder> => {
    const response = await apiClient.post(`/digipos/orders/${id}/void`, { reason });
    return response.data;
  },

  getPromos: async (): Promise<PosPromoItem[]> => {
    const response = await apiClient.get('/digipos/promos');
    return response.data;
  },

  createPromo: async (payload: any): Promise<PosPromoItem> => {
    const response = await apiClient.post('/digipos/promos', payload);
    return response.data;
  },

  updatePromo: async (id: string, payload: any): Promise<PosPromoItem> => {
    const response = await apiClient.put(`/digipos/promos/${id}`, payload);
    return response.data;
  },

  deletePromo: async (id: string) => {
    const response = await apiClient.delete(`/digipos/promos/${id}`);
    return response.data;
  },

  validateCoupon: async (code: string, subtotal: number) => {
    const response = await apiClient.post('/digipos/promos/validate', { code, subtotal });
    return response.data;
  },

  getTables: async (outletId?: string): Promise<PosTableItem[]> => {
    const response = await apiClient.get('/digipos/tables', { params: { outletId } });
    return response.data;
  },

  createTable: async (payload: { outletId?: string; tableNumber: string; capacity?: number; status?: string; notes?: string }): Promise<PosTableItem> => {
    const response = await apiClient.post('/digipos/tables', payload);
    return response.data;
  },

  updateTable: async (id: string, payload: any): Promise<PosTableItem> => {
    const response = await apiClient.put(`/digipos/tables/${id}`, payload);
    return response.data;
  },

  deleteTable: async (id: string) => {
    const response = await apiClient.delete(`/digipos/tables/${id}`);
    return response.data;
  },

  moveTable: async (fromTableId: string, toTableId: string) => {
    const response = await apiClient.post('/digipos/tables/move', { fromTableId, toTableId });
    return response.data;
  },

  getDebts: async (params?: { status?: string; customerId?: string; search?: string }): Promise<PosDebtItem[]> => {
    const response = await apiClient.get('/digipos/debts', { params });
    return response.data;
  },

  getDebtDetail: async (id: string): Promise<PosDebtItem> => {
    const response = await apiClient.get(`/digipos/debts/${id}`);
    return response.data;
  },

  payDebt: async (id: string, payload: { amount: number; method: string; notes?: string }): Promise<PosDebtItem> => {
    const response = await apiClient.post(`/digipos/debts/${id}/pay`, payload);
    return response.data;
  },

  getConsolidatedOverview: async (): Promise<PosConsolidatedOverview> => {
    const response = await apiClient.get('/digipos/consolidated/overview');
    return response.data;
  },

  seedSampleData: async (outletId?: string): Promise<{ success: boolean; message: string; alreadySeeded?: boolean; totalProducts?: number }> => {
    const response = await apiClient.post('/digipos/seed-sample-data', { outletId });
    return response.data;
  },
};

export interface PosActiveShiftOverview {
  outletId: string;
  outletName: string;
  outletCode: string;
  isMain: boolean;
  hasActiveShift: boolean;
  shiftId: string | null;
  cashierName: string | null;
  openedAt: string | null;
  initialCash: number;
  expectedCash: number;
  totalTransactions: number;
  totalSales: number;
}

export interface PosSalesByOutlet {
  outletId: string;
  outletName: string;
  outletCode: string;
  isMain: boolean;
  totalRevenue: number;
  orderCount: number;
  avgBasket: number;
}

export interface PosTopProduct {
  productId: string;
  productName: string;
  totalSold: number;
  totalRevenue: number;
}

export interface PosTopCustomer {
  customerId: string;
  customerName: string;
  orderCount: number;
  totalSpent: number;
}

export interface PosConsolidatedOverview {
  summary: {
    totalOutlets: number;
    activeShiftsCount: number;
    totalTenantRevenue: number;
    totalTenantOrders: number;
    totalProducts?: number;
    totalCustomers?: number;
  };
  activeShifts: PosActiveShiftOverview[];
  salesByOutlet: PosSalesByOutlet[];
  topProducts: PosTopProduct[];
  topCustomers: PosTopCustomer[];
  recentOrders: any[];
}

