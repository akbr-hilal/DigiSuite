import { apiClient } from './axios-client';

export interface CashDigiTransactionItem {
  id: string;
  tenantId: string;
  outletId?: string;
  outletName?: string;
  type: 'IN' | 'OUT';
  category: string;
  amount: number;
  taxAmount?: number;
  paymentMethod: string;
  description: string;
  referenceId?: string;
  source: 'POS_ORDER' | 'POS_DEBT_PAYMENT' | 'POS_VOID' | 'PURCHASE_ORDER' | 'MANUAL' | 'OCR_SCAN' | 'STOCK_INITIAL' | 'DIGIPAY_VAULT' | string;
  createdById?: string;
  createdByName?: string;
  transactionDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface CashDigiOverviewResponse {
  module: string;
  tenantId: string;
  outletId?: string;
  status: string;
  currentBalance?: number;
  netCashFlow?: number;
  todayIn?: number;
  todayOut?: number;
  monthIn?: number;
  monthOut?: number;
  stats: {
    totalIncome: number;
    totalExpense: number;
    netProfit: number;
    totalTax?: number;
    todayTax?: number;
    allTimeIncome: number;
    allTimeExpense: number;
    allTimeProfit: number;
    todayIncome: number;
    todayExpense: number;
    monthIncome?: number;
    monthExpense?: number;
    transactionCount: number;
  };
}

export interface CashDigiTransactionsResponse {
  items: CashDigiTransactionItem[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface CreateCashDigiTxPayload {
  type: 'IN' | 'OUT';
  category: string;
  amount: number;
  taxAmount?: number;
  paymentMethod?: string;
  description?: string;
  transactionDate?: string;
  outletId?: string;
}

export const cashDigiApi = {
  async getOverview(outletId?: string): Promise<CashDigiOverviewResponse> {
    const params = outletId && outletId !== 'ALL' ? { outletId } : {};
    const res = await apiClient.get('/cashdigi/overview', { params });
    return res.data;
  },

  async getTransactions(params?: {
    type?: string;
    category?: string;
    outletId?: string;
    search?: string;
    startDate?: string;
    endDate?: string;
    page?: number;
    limit?: number;
  }): Promise<CashDigiTransactionsResponse> {
    const cleanParams: any = { ...params };
    if (cleanParams.outletId === 'ALL') {
      delete cleanParams.outletId;
    }
    const res = await apiClient.get('/cashdigi/transactions', { params: cleanParams });
    return res.data;
  },

  async createTransaction(payload: CreateCashDigiTxPayload): Promise<CashDigiTransactionItem> {
    const res = await apiClient.post('/cashdigi/transactions', payload);
    return res.data;
  },

  async deleteTransaction(id: string): Promise<{ success: boolean; message: string }> {
    const res = await apiClient.delete(`/cashdigi/transactions/${id}`);
    return res.data;
  },

  async scanOCR(payload?: {
    imageUrl?: string;
    supplierName?: string;
    totalAmount?: number;
    taxAmount?: number;
    itemsCount?: number;
  }): Promise<any> {
    const res = await apiClient.post('/cashdigi/ocr-scan', payload || {});
    return res.data;
  },
};
