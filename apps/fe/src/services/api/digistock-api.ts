import { apiClient } from './axios-client';

export interface DigiStockItem {
  id: string;
  sku: string;
  name: string;
  category: string;
  categoryId?: string;
  stock: number;
  unit: string;
  price: number;
  costPrice: number;
  minStock: number;
  status: 'AMAN' | 'MENIPIS' | 'HABIS';
  shelfLocation?: string;
  imageUrl?: string;
  outletId?: string;
}

export interface DigiStockSummaryResponse {
  module: string;
  tenantId: string;
  outletId?: string;
  status: string;
  stats: {
    totalItems: number;
    safeStockItems: number;
    lowStockItems: number;
    outOfStockItems: number;
    totalAssetValue: number;
  };
}

export interface DigiStockMovementItem {
  id: string;
  tenantId: string;
  outletId?: string;
  productId: string;
  productName: string;
  sku?: string;
  type: 'IN' | 'OUT' | 'ADJUSTMENT';
  quantity: number;
  previousStock: number;
  currentStock: number;
  reason:
    | 'POS_SALE'
    | 'POS_VOID_RESTORE'
    | 'RESTOCK'
    | 'DAMAGE_SPOILED'
    | 'MANUAL_ADJUSTMENT'
    | 'INITIAL_IMPORT'
    | 'TRANSFER_IN'
    | 'TRANSFER_OUT'
    | 'PURCHASE_ORDER';
  referenceId?: string;
  notes?: string;
  createdById?: string;
  createdByName?: string;
  createdAt: string;
}

export interface DigiStockMovementsResponse {
  items: DigiStockMovementItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface AdjustStockPayload {
  productId: string;
  adjustmentType: 'RESTOCK' | 'DAMAGE_SPOILED' | 'MANUAL_ADJUSTMENT';
  quantity: number;
  notes?: string;
  outletId?: string;
}

// -----------------------------------------------------------------------------
// Inter-Branch Transfer Interfaces
// -----------------------------------------------------------------------------
export interface DigiStockTransferItemData {
  id?: string;
  productId: string;
  productName: string;
  sku?: string;
  quantity: number;
  unit?: string;
  notes?: string;
}

export interface DigiStockTransfer {
  id: string;
  tenantId: string;
  transferNumber: string;
  fromOutletId: string;
  fromOutletName: string;
  toOutletId: string;
  toOutletName: string;
  status: 'PENDING' | 'IN_TRANSIT' | 'COMPLETED' | 'REJECTED' | 'CANCELLED';
  totalItems: number;
  totalQuantity: number;
  notes?: string;
  requestedById?: string;
  requestedByName?: string;
  approvedById?: string;
  approvedByName?: string;
  receivedById?: string;
  receivedByName?: string;
  shippedAt?: string;
  receivedAt?: string;
  items: DigiStockTransferItemData[];
  createdAt: string;
  updatedAt: string;
}

export interface CreateStockTransferPayload {
  fromOutletId: string;
  toOutletId: string;
  notes?: string;
  items: Array<{
    productId: string;
    quantity: number;
    notes?: string;
  }>;
}

// -----------------------------------------------------------------------------
// Supplier Interfaces
// -----------------------------------------------------------------------------
export interface DigiStockSupplier {
  id: string;
  tenantId: string;
  code: string;
  name: string;
  contactPerson?: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
  category: string;
  paymentTerms: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSupplierPayload {
  code?: string;
  name: string;
  contactPerson?: string;
  phoneNumber?: string;
  email?: string;
  address?: string;
  category?: string;
  paymentTerms?: string;
}

export interface UpdateSupplierPayload extends Partial<CreateSupplierPayload> {
  isActive?: boolean;
}

// -----------------------------------------------------------------------------
// Purchase Order (PO) Interfaces
// -----------------------------------------------------------------------------
export interface DigiStockPurchaseOrderItemData {
  id?: string;
  productId: string;
  productName: string;
  sku?: string;
  orderedQuantity: number;
  receivedQuantity: number;
  unitCost: number;
  subtotal: number;
  unit?: string;
}

export interface DigiStockPurchaseOrder {
  id: string;
  tenantId: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  outletId: string;
  outletName: string;
  status: 'DRAFT' | 'ORDERED' | 'RECEIVED' | 'CANCELLED';
  totalAmount: number;
  orderDate?: string;
  expectedDate?: string;
  receivedDate?: string;
  paymentStatus: 'UNPAID' | 'PAID';
  notes?: string;
  createdById?: string;
  createdByName?: string;
  items: DigiStockPurchaseOrderItemData[];
  createdAt: string;
  updatedAt: string;
}

export interface CreatePurchaseOrderPayload {
  supplierId: string;
  outletId: string;
  orderDate?: string;
  expectedDate?: string;
  notes?: string;
  items: Array<{
    productId: string;
    orderedQuantity: number;
    unitCost: number;
    unit?: string;
  }>;
}

export interface ReceivePurchaseOrderPayload {
  receivedDate?: string;
  notes?: string;
  items?: Array<{
    productId: string;
    receivedQuantity: number;
  }>;
}

export const digiStockApi = {
  // 1. Summary (Multi-Branch Scoped)
  async getSummary(outletId?: string): Promise<DigiStockSummaryResponse> {
    const res = await apiClient.get('/digistock/summary', { params: { outletId } });
    return res.data;
  },

  // 2. Stock Catalog Items (Multi-Branch Scoped)
  async getItems(params?: {
    outletId?: string;
    search?: string;
    categoryId?: string;
    status?: string;
  }): Promise<DigiStockItem[]> {
    const res = await apiClient.get('/digistock/items', { params });
    return res.data;
  },

  // 3. Stock Movements (Kartu Stok)
  async getMovements(params?: {
    outletId?: string;
    productId?: string;
    type?: string;
    reason?: string;
    page?: number;
    limit?: number;
  }): Promise<DigiStockMovementsResponse> {
    const res = await apiClient.get('/digistock/movements', { params });
    return res.data;
  },

  // 4. Stock Adjustment / Opname
  async adjustStock(payload: AdjustStockPayload): Promise<{
    success: boolean;
    message: string;
    product: any;
    movement: DigiStockMovementItem;
  }> {
    const res = await apiClient.post('/digistock/adjust', payload);
    return res.data;
  },

  // 5. Inter-Branch Transfers
  async getTransfers(params?: {
    status?: string;
    fromOutletId?: string;
    toOutletId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: DigiStockTransfer[]; total: number; page: number; limit: number; totalPages: number }> {
    const res = await apiClient.get('/digistock/transfers', { params });
    return res.data;
  },

  async getTransferById(id: string): Promise<DigiStockTransfer> {
    const res = await apiClient.get(`/digistock/transfers/${id}`);
    return res.data;
  },

  async createTransfer(payload: CreateStockTransferPayload): Promise<DigiStockTransfer> {
    const res = await apiClient.post('/digistock/transfers', payload);
    return res.data;
  },

  async shipTransfer(id: string): Promise<{ success: boolean; message: string; transfer: DigiStockTransfer }> {
    const res = await apiClient.put(`/digistock/transfers/${id}/ship`);
    return res.data;
  },

  async receiveTransfer(id: string): Promise<{ success: boolean; message: string; transfer: DigiStockTransfer }> {
    const res = await apiClient.put(`/digistock/transfers/${id}/receive`);
    return res.data;
  },

  async cancelTransfer(id: string, reason?: string): Promise<{ success: boolean; message: string; transfer: DigiStockTransfer }> {
    const res = await apiClient.put(`/digistock/transfers/${id}/cancel`, { reason });
    return res.data;
  },

  // 6. Suppliers
  async getSuppliers(params?: { search?: string; category?: string; isActive?: boolean }): Promise<DigiStockSupplier[]> {
    const res = await apiClient.get('/digistock/suppliers', { params });
    return res.data;
  },

  async createSupplier(payload: CreateSupplierPayload): Promise<DigiStockSupplier> {
    const res = await apiClient.post('/digistock/suppliers', payload);
    return res.data;
  },

  async updateSupplier(id: string, payload: UpdateSupplierPayload): Promise<DigiStockSupplier> {
    const res = await apiClient.put(`/digistock/suppliers/${id}`, payload);
    return res.data;
  },

  async deleteSupplier(id: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete(`/digistock/suppliers/${id}`);
    return res.data;
  },

  // 7. Purchase Orders
  async getPurchaseOrders(params?: {
    status?: string;
    supplierId?: string;
    outletId?: string;
    search?: string;
    page?: number;
    limit?: number;
  }): Promise<{ items: DigiStockPurchaseOrder[]; total: number; page: number; limit: number; totalPages: number }> {
    const res = await apiClient.get('/digistock/purchase-orders', { params });
    return res.data;
  },

  async getPurchaseOrderById(id: string): Promise<DigiStockPurchaseOrder> {
    const res = await apiClient.get(`/digistock/purchase-orders/${id}`);
    return res.data;
  },

  async createPurchaseOrder(payload: CreatePurchaseOrderPayload): Promise<DigiStockPurchaseOrder> {
    const res = await apiClient.post('/digistock/purchase-orders', payload);
    return res.data;
  },

  async receivePurchaseOrder(id: string, payload?: ReceivePurchaseOrderPayload): Promise<{
    success: boolean;
    message: string;
    purchaseOrder: DigiStockPurchaseOrder;
  }> {
    const res = await apiClient.put(`/digistock/purchase-orders/${id}/receive`, payload);
    return res.data;
  },

  // 8. Multi-Branch Consolidation Report (Owner View)
  async getConsolidation(): Promise<DigiStockConsolidationResponse> {
    const res = await apiClient.get('/digistock/consolidation');
    return res.data;
  },

  // 9. Batch Excel Stock Import (Admin Gudang & Owner)
  async importExcel(payload: ImportStockExcelPayload): Promise<ImportStockExcelResponse> {
    const res = await apiClient.post('/digistock/import-excel', payload);
    return res.data;
  },

  // 10. Analytics: Product Movement (Fast, Slow & Dead Stock)
  async getProductMovement(outletId?: string): Promise<ProductMovementResponse> {
    const res = await apiClient.get('/digistock/analytics/product-movement', { params: { outletId } });
    return res.data;
  },

  // 11. Analytics: PO Delivery SLA Performance
  async getPoDeliveryPerformance(): Promise<PoDeliveryPerformanceResponse> {
    const res = await apiClient.get('/digistock/analytics/po-delivery-performance');
    return res.data;
  },
};

// -----------------------------------------------------------------------------
// Multi-Branch Consolidation Interfaces (Owner Executive View)
// -----------------------------------------------------------------------------
export interface DigiStockOutletMeta {
  id: string;
  name: string;
  code: string;
  isPrimary: boolean;
  address: string;
}

export interface DigiStockBranchSummary {
  outletId: string;
  outletName: string;
  outletCode: string;
  isPrimary: boolean;
  address: string;
  totalItems: number;
  totalStock: number;
  totalAssetValue: number;
  safeCount: number;
  lowStockCount: number;
  outOfStockCount: number;
  healthScore: number;
}

export interface DigiStockMatrixItem {
  productId: string;
  sku: string;
  name: string;
  category: string;
  categoryId?: string;
  price: number;
  costPrice: number;
  unit: string;
  totalConsolidatedStock: number;
  branchStocks: Record<
    string,
    {
      stock: number;
      minStock: number;
      status: 'AMAN' | 'MENIPIS' | 'HABIS';
      shelfLocation?: string;
    }
  >;
  hasDisparity: boolean;
  disparityDetails: string[];
}

export interface DigiStockConsolidationResponse {
  tenantId: string;
  generatedAt: string;
  outlets: DigiStockOutletMeta[];
  branchSummaries: DigiStockBranchSummary[];
  overallStats: {
    totalBranches: number;
    totalSkus: number;
    totalUnits: number;
    totalAssetValuation: number;
    criticalDisparitiesCount: number;
  };
  matrix: DigiStockMatrixItem[];
}

// -----------------------------------------------------------------------------
// Excel Import Interfaces
// -----------------------------------------------------------------------------
export interface ImportStockItemRow {
  sku?: string;
  name: string;
  category?: string;
  price?: number;
  costPrice?: number;
  stock: number;
  minStock?: number;
  unit?: string;
  shelfLocation?: string;
}

export interface ImportStockExcelPayload {
  outletId: string;
  mode?: 'UPSERT' | 'CREATE_ONLY';
  items: ImportStockItemRow[];
}

export interface ImportStockExcelResponse {
  success: boolean;
  message: string;
  totalProcessed: number;
  createdCount: number;
  updatedCount: number;
  errors: string[];
}

// -----------------------------------------------------------------------------
// Stock Movement & PO Delivery SLA Interfaces
// -----------------------------------------------------------------------------
export interface ProductMovementItem {
  id: string;
  name: string;
  sku: string;
  category: string;
  price: number;
  costPrice: number;
  stock: number;
  stockValue: number;
  totalSold: number;
  lastMovedAt: string | null;
  classification: 'FAST_MOVING' | 'SLOW_MOVING' | 'DEAD_STOCK' | 'UNSOLD_NO_STOCK';
  classificationLabel: string;
  reason: string;
  recommendation: string;
}

export interface ProductMovementResponse {
  summary: {
    totalProducts: number;
    fastMovingCount: number;
    slowMovingCount: number;
    deadStockCount: number;
    deadStockCapital: number;
    totalStockCapital: number;
    deadStockPercentage: number;
  };
  items: ProductMovementItem[];
}

export interface PoDeliveryItem {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  outletId: string;
  outletName: string;
  status: string;
  totalAmount: number;
  orderDate: string;
  expectedDate: string | null;
  receivedDate: string | null;
  deliveryStatus: 'ON_TIME' | 'LATE' | 'OVERDUE' | 'ON_SCHEDULE' | 'DRAFT' | 'CANCELLED';
  statusLabel: string;
  delayDays: number;
}

export interface SupplierSlaItem {
  supplierId: string;
  supplierName: string;
  totalOrders: number;
  onTimeCount: number;
  lateCount: number;
  overdueCount: number;
  totalSpend: number;
  onTimeRate: number;
  reliabilityScore: 'EXCELLENT' | 'GOOD' | 'POOR';
}

export interface PoDeliveryPerformanceResponse {
  summary: {
    totalPOs: number;
    onTimeCount: number;
    lateCount: number;
    overdueCount: number;
    onScheduleCount: number;
    overallOnTimeRate: number;
  };
  supplierSLA: SupplierSlaItem[];
  orders: PoDeliveryItem[];
}


